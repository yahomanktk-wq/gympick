// 2026-12-15: Supabase 로그인 에러(영어)를 한글 안내로 바꾼다.
// 모르는 메시지는 일반 안내로 (영어 원문을 그대로 보여주지 않음)

const RULES: { test: RegExp; ko: string }[] = [
  { test: /invalid login credentials|invalid (email|password)/i, ko: '이메일 또는 비밀번호가 맞지 않아요.' },
  { test: /email not confirmed/i,                                   ko: '이메일 인증이 아직 안 됐어요. 메일함에서 인증 링크를 눌러 주세요.' },
  { test: /user not found/i,                                        ko: '가입되지 않은 이메일이에요.' },
  { test: /too many|rate limit|over_request/i,                      ko: '시도 횟수가 많아요. 잠시 후 다시 시도해 주세요.' },
  { test: /network|failed to fetch|timeout|timed out/i,             ko: '네트워크 연결을 확인한 뒤 다시 시도해 주세요.' },
  { test: /banned|disabled/i,                                       ko: '사용할 수 없는 계정이에요. 문의해 주세요.' },
];

export function toKoreanAuthError(message: string | null | undefined): string {
  const m = message ?? '';
  for (const r of RULES) if (r.test.test(m)) return r.ko;
  return '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
