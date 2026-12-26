/** Test accounts made by admin-test-account. No e-mail may ever be sent to them. */
export const isTestAccountEmail = (email: string | null | undefined) =>
  /^uitest\.[a-z0-9._+-]+@northbkk\.ac\.th$/i.test(email?.trim() ?? '')

export const SKIPPED_TEST_ACCOUNT = 'skipped-test-account'
