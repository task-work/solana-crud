import type { NextConfig } from "next";
import fs from 'fs';
import path from 'path';

const env = process.env.PROGRAM_ENV || 'development';
const contractPathMap: Record<string, string> = {
  development: 'anchor/target',
  test: 'app/anchor/test',
  production: 'app/anchor/production',
};

const sourceContractDir = contractPathMap[env];
if (!sourceContractDir) {
  throw new Error(`Unknown PROGRAM_ENV: ${env}`);
}

const targetContractDir = 'app/anchor/run-time';
copyDir(sourceContractDir, targetContractDir, ['idl', 'types']);

const nextConfig: NextConfig = {
  serverExternalPackages: ["ws"],
  allowedDevOrigins: [],
};

function copyDir(src: string, dest: string, allowDirs: (string | RegExp)[] = [], baseSrc: string = src) {
  fs.rmSync(dest, { recursive: true, force: true })
  fs.mkdirSync(dest, { recursive: true })

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {

    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    const relPath = path.relative(baseSrc, srcPath).replace(/\\/g, '/')

    const allowed = allowDirs.some(rule =>
      rule instanceof RegExp
        ? rule.test(relPath)
        : relPath === rule || relPath.startsWith(rule + '/')
    )

    if (!allowed) continue;

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath, allowDirs, baseSrc);
    } else {
      fs.mkdirSync(path.dirname(destPath), { recursive: true })
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

export default nextConfig;
