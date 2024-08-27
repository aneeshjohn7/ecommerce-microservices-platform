export const TEST_TOKENS = {
  VALID_TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEyMyIsImlhdCI6MTcwMDAwMDAwMH0.test',
  EXPIRED_TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ1c2VyLTEyMyIsImlhdCI6MTAwMDAwMDAwfQ.expired',
  INVALID_TOKEN: 'invalid.token.here',
  MALFORMED_TOKEN: 'bearer-only-no-dot',
};

export const TEST_USER_ID = 'user-123';

export const TEST_HEADERS = {
  withValidAuth: {
    authorization: `Bearer ${TEST_TOKENS.VALID_TOKEN}`,
  },
  withExpiredAuth: {
    authorization: `Bearer ${TEST_TOKENS.EXPIRED_TOKEN}`,
  },
  withInvalidAuth: {
    authorization: `Bearer ${TEST_TOKENS.INVALID_TOKEN}`,
  },
  withoutAuth: {},
};
