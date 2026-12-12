import { execSync } from 'node:child_process';
import path from 'node:path';

export default function globalSetup() {
  const backendDir = path.resolve(__dirname, '..');
  const testDbUrl = 'file:./test.db';

  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: testDbUrl },
    stdio: 'pipe',
  });
}
