import { UploadOwnerType } from '@prisma/client';
import { afterEach, expect, it, vi } from 'vitest';
import type { PrismaService } from '../src/common/prisma.service.js';
import { UploadsService } from '../src/uploads/uploads.service.js';

afterEach(() => vi.unstubAllEnvs());

it('does not sign an empty-body checksum for images uploaded later', async () => {
  vi.stubEnv('S3_ENDPOINT', 'http://127.0.0.1:19000');
  vi.stubEnv('S3_PUBLIC_URL', 'http://127.0.0.1:19000/test-uploads');
  vi.stubEnv('S3_BUCKET', 'test-uploads');
  vi.stubEnv('S3_REGION', 'us-east-1');
  vi.stubEnv('S3_ACCESS_KEY', 'presign-test');
  vi.stubEnv('S3_SECRET_KEY', 'presign-test-only');
  const create = vi.fn().mockResolvedValue({ id: 'upload-1' });
  const service = new UploadsService({ upload: { create } } as unknown as PrismaService);
  const { uploadUrl } = await service.presign({ mimeType: 'image/png', size: 68 }, {
    type: UploadOwnerType.RESIDENT,
    id: 'resident-1',
    residentId: 'resident-1',
  });

  const params = new URL(uploadUrl).searchParams;
  expect(params.get('X-Amz-Signature')).toBeTruthy();
  expect([...params.keys()].some((key) => /checksum/i.test(key))).toBe(false);
  expect(params.get('X-Amz-SignedHeaders')).not.toMatch(/checksum|content-md5/i);
  expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ mimeType: 'image/png', size: 68 }) });
});
