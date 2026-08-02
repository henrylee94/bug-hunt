export function createMockDate(isoString: string): Date {
  return new Date(isoString);
}

export function generateRandomId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function expectToThrow(fn: () => Promise<unknown>): Promise<Error> {
  try {
    await fn();
    throw new Error('Expected function to throw, but it did not');
  } catch (error) {
    if (error instanceof Error && error.message === 'Expected function to throw, but it did not') {
      throw error;
    }
    return error as Error;
  }
}
