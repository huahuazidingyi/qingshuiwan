import { Body, Controller, Get, Headers, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { CurrentResident } from '../auth/current-principal.decorator.js';
import { ResidentGuard } from '../auth/resident.guard.js';
import { parseInput } from '../common/validation.js';
import type { ResidentPrincipal } from '../common/http.js';
import { CommunitySnapshotService } from './community-snapshot.service.js';
import { ResidentActionsService } from './resident-actions.service.js';

const noteSchema = z.object({ note: z.string().max(300).optional() });
const voteSchema = z.object({ optionIds: z.array(z.string().min(1)).min(1).max(10) });
const postSchema = z.object({ content: z.string().trim().min(1).max(300), image: z.string().max(1000).optional() });
const commentSchema = z.object({ content: z.string().trim().min(1).max(200) });
const needSchema = z.object({
  category: z.string().trim().min(1).max(30),
  title: z.string().trim().min(1).max(40),
  description: z.string().trim().min(1).max(1000),
  expectTime: z.string().trim().min(1).max(100),
  points: z.number().int().min(0).max(1000).default(0),
});
const needCompleteSchema = z.object({ image: z.string().max(1000).optional(), note: z.string().max(500).optional() });
const programSchema = z.object({
  activityId: z.string().min(1), programType: z.string().trim().min(1).max(30),
  programName: z.string().trim().min(1).max(100), note: z.string().max(500).default(''),
});
const feedbackSchema = z.object({
  category: z.string().trim().min(1).max(30), title: z.string().trim().min(1).max(40),
  content: z.string().trim().min(1).max(500), contact: z.string().max(100).optional(),
  anonymous: z.boolean().default(false),
});

@ApiTags('居民端-社区')
@ApiBearerAuth()
@UseGuards(ResidentGuard)
@Controller('community')
export class ResidentController {
  constructor(private readonly snapshot: CommunitySnapshotService, private readonly actions: ResidentActionsService) {}

  @Get('snapshot')
  @ApiOperation({ summary: '获取居民端完整业务快照' })
  getSnapshot(@CurrentResident() resident: ResidentPrincipal) { return this.snapshot.forResident(resident.id); }

  @Post('services/:id/enroll')
  @HttpCode(200)
  enroll(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Headers('idempotency-key') key?: string) {
    return this.actions.enroll(resident.id, id, { idempotencyKey: key });
  }

  @Post('services/:id/complete')
  @HttpCode(200)
  completeService(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Headers('idempotency-key') key?: string) {
    return this.actions.completeService(resident.id, id, { idempotencyKey: key });
  }

  @Post('rewards/:id/redeem')
  @HttpCode(200)
  redeem(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Headers('idempotency-key') key?: string) {
    return this.actions.redeem(resident.id, id, { idempotencyKey: key });
  }

  @Post('topics/:id/vote')
  @HttpCode(200)
  castVote(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(voteSchema, body);
    return this.actions.castVote(resident.id, id, input.optionIds, { idempotencyKey: key });
  }

  @Post('checkin')
  @HttpCode(200)
  checkIn(@CurrentResident() resident: ResidentPrincipal, @Headers('idempotency-key') key?: string) {
    return this.actions.claimDailyCheckIn(resident.id, { idempotencyKey: key });
  }

  @Post('posts')
  publishPost(@CurrentResident() resident: ResidentPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(postSchema, body);
    return this.actions.publishPost(resident.id, resident.nickname, input.content, input.image, { idempotencyKey: key });
  }

  @Post('posts/:id/like')
  @HttpCode(200)
  likePost(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Headers('idempotency-key') key?: string) {
    return this.actions.likePost(resident.id, resident.nickname, id, { idempotencyKey: key });
  }

  @Post('posts/:id/comments')
  addComment(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(commentSchema, body);
    return this.actions.addComment(resident.id, resident.nickname, id, input.content, { idempotencyKey: key });
  }

  @Post('needs')
  publishNeed(@CurrentResident() resident: ResidentPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(needSchema, body);
    return this.actions.publishNeed(resident.id, resident.nickname, input, { idempotencyKey: key });
  }

  @Post('needs/:id/respond')
  @HttpCode(200)
  respondNeed(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Headers('idempotency-key') key?: string) {
    return this.actions.respondNeed(resident.id, resident.nickname, id, { idempotencyKey: key });
  }

  @Post('needs/:id/complete')
  @HttpCode(200)
  completeNeed(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(needCompleteSchema, body);
    return this.actions.completeNeed(resident.id, id, input.image, input.note, { idempotencyKey: key });
  }

  @Post('activities/:id/signup')
  @HttpCode(200)
  signupActivity(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(noteSchema, body);
    return this.actions.signupActivity(resident.id, id, input.note, { idempotencyKey: key });
  }

  @Post('activities/:id/programs')
  submitProgram(@CurrentResident() resident: ResidentPrincipal, @Param('id') id: string, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const raw = (body ?? {}) as Record<string, unknown>;
    const input = parseInput(programSchema, { ...raw, activityId: id });
    return this.actions.submitProgram(resident.id, resident.nickname, input, { idempotencyKey: key });
  }

  @Post('feedback')
  submitFeedback(@CurrentResident() resident: ResidentPrincipal, @Body() body: unknown, @Headers('idempotency-key') key?: string) {
    const input = parseInput(feedbackSchema, body);
    return this.actions.submitFeedback(resident.id, resident.nickname, input, { idempotencyKey: key });
  }
}
