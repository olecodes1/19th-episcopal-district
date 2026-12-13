import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config: Config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    // Mock the entire AWS SDK — it ships ESM-only and can't be loaded by Jest's
    // CommonJS transform. Our storage tests only exercise the pure helper
    // functions (keyFromUrl, ALLOWED_TYPES) so we don't need real S3 calls.
    "^@aws-sdk/(.*)$": "<rootDir>/__mocks__/aws-sdk.ts",
  },
  testMatch: ["<rootDir>/__tests__/**/*.test.ts", "<rootDir>/__tests__/**/*.test.tsx"],
};

export default createJestConfig(config);
