import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { DeleteObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { UploadOwnerType } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../common/prisma.service.js';

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
  ['application/pdf', '.pdf'],
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const URL_EXPIRES_IN = 10 * 60;

type Owner = { type: UploadOwnerType; id: string; residentId?: string };

@Injectable()
export class UploadsService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;
  private readonly storageConfigured: boolean;

  constructor(private readonly prisma: PrismaService) {
    const endpoint = process.env.S3_ENDPOINT || undefined;
    this.bucket = process.env.S3_BUCKET || 'qsw-uploads';
    this.publicBaseUrl = (process.env.S3_PUBLIC_URL || '').trim().replace(/\/+$/, '');
    const publicUrl = URL.canParse(this.publicBaseUrl) ? new URL(this.publicBaseUrl) : null;
    this.storageConfigured = Boolean(publicUrl && ['http:', 'https:'].includes(publicUrl.protocol) && !publicUrl.username && !publicUrl.password && !publicUrl.search && !publicUrl.hash && process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY);
    this.client = new S3Client({
      // The client supplies the bytes later; do not checksum an empty presign body.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      region: process.env.S3_REGION || 'us-east-1',
      ...(endpoint ? { endpoint, forcePathStyle: true } : {}),
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || '',
        secretAccessKey: process.env.S3_SECRET_KEY || '',
      },
    });
  }

  async presign(input: unknown, owner: Owner) {
    const body = input && typeof input === 'object' ? input as Record<string, unknown> : {};
    const mimeType = String(body.mimeType ?? '').toLowerCase();
    const size = Number(body.size ?? 0);
    const safeExtension = ALLOWED_MIME_TYPES.get(mimeType);
    if (!safeExtension) {
      throw new BadRequestException({ code: 'UPLOAD_TYPE_NOT_ALLOWED', message: '仅支持 JPG、PNG、WebP、GIF 图片或 PDF 文件。' });
    }
    if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_UPLOAD_BYTES) {
      throw new BadRequestException({ code: 'UPLOAD_SIZE_INVALID', message: '文件大小不能超过 10MB。' });
    }
    if (!this.storageConfigured) {
      throw new ServiceUnavailableException({ code: 'UPLOAD_STORAGE_NOT_CONFIGURED', message: '图片存储尚未配置，请联系管理员。' });
    }
    const prefix = owner.type === UploadOwnerType.ADMIN ? 'admin' : 'resident';
    const objectKey = `${prefix}/${owner.id}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}${safeExtension}`;
    const publicUrl = `${this.publicBaseUrl}/${objectKey}`;
    const uploadUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        ContentType: mimeType,
        ContentLength: size,
      }),
      { expiresIn: URL_EXPIRES_IN },
    );
    const upload = await this.prisma.upload.create({
      data: {
        objectKey,
        url: publicUrl,
        mimeType,
        size,
        ownerType: owner.type,
        ownerId: owner.id,
        residentId: owner.residentId,
      },
    });
    return { uploadId: upload.id, uploadUrl, publicUrl, expiresIn: URL_EXPIRES_IN };
  }

  async confirm(id: string, owner: Owner) {
    const upload = await this.prisma.upload.findUnique({ where: { id } });
    if (!upload || upload.ownerType !== owner.type || upload.ownerId !== owner.id) {
      throw new NotFoundException({ code: 'UPLOAD_NOT_FOUND', message: '未找到该上传记录。' });
    }
    if (upload.confirmedAt) return { uploadId: upload.id, publicUrl: upload.url, confirmedAt: upload.confirmedAt };
    try {
      const head = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: upload.objectKey }));
      if (head.ContentLength && head.ContentLength > MAX_UPLOAD_BYTES) {
        await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: upload.objectKey }));
        await this.prisma.upload.delete({ where: { id: upload.id } });
        throw new BadRequestException({ code: 'UPLOAD_SIZE_INVALID', message: '上传文件超过大小限制。' });
      }
      if (head.ContentLength !== upload.size || head.ContentType?.toLowerCase() !== upload.mimeType) {
        throw new BadRequestException({ code: 'UPLOAD_METADATA_MISMATCH', message: '上传文件与申报的大小或类型不一致，请重新选择。' });
      }
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new BadRequestException({ code: 'UPLOAD_NOT_FOUND_IN_STORAGE', message: '文件尚未成功上传到存储服务。' });
    }
    const confirmed = await this.prisma.upload.update({ where: { id }, data: { confirmedAt: new Date() } });
    return { uploadId: confirmed.id, publicUrl: confirmed.url, confirmedAt: confirmed.confirmedAt };
  }
}
