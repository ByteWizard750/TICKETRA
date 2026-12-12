import { execSync } from 'node:child_process';
import path from 'node:path';
import dotenv from 'dotenv';

export default function globalSetup(): void {
  const backendDir = path.resolve(__dirname, '..');
  dotenv.config({ path: path.resolve(backendDir, '../.env') });
  dotenv.config({ path: path.resolve(backendDir, '.env') });

  execSync('npx prisma migrate deploy', {
    cwd: backendDir,
    stdio: 'inherit',
  });
}
