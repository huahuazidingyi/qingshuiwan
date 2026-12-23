import { describe, expect, it } from 'vitest';
import { describeWechatPhoneFailure } from '../src/auth/auth.service.js';

describe('describeWechatPhoneFailure', () => {
  it('explains missing phone capability as an authorization problem', () => {
    expect(describeWechatPhoneFailure(48001, 'api unauthorized')).toEqual({
      code: 'WECHAT_PHONE_UNAUTHORIZED',
      message: '当前小程序尚未获得手机号快捷验证权限，请确认已完成微信认证且已开通该能力。',
    });
  });

  it('explains expired phone authorization codes', () => {
    expect(describeWechatPhoneFailure(40029, 'invalid code').code).toBe('WECHAT_PHONE_CODE_INVALID');
    expect(describeWechatPhoneFailure(40163, 'code been used').message).toBe('手机号授权已失效，请重新授权。');
  });

  it('keeps unknown WeChat failures diagnosable', () => {
    expect(describeWechatPhoneFailure(90001, 'system error')).toEqual({
      code: 'WECHAT_PHONE_FAILED',
      message: '微信手机号授权失败（微信错误码 90001）：system error',
    });
  });
});