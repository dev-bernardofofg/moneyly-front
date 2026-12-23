/**
 * Copia o SDK compat do Firebase de node_modules para public/firebase-sdk, que o
 * firebase-messaging-sw.js importa. Assim o service worker usa a mesma versão do pacote do app,
 * sem depender de CDN (service worker não aceita SRI em importScripts).
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

const SDK_FILES = ['firebase-app-compat.js', 'firebase-messaging-compat.js'];
const SOURCE_DIR = path.join(__dirname, '..', 'node_modules', 'firebase');
const DEFAULT_TARGET_DIR = path.join(__dirname, '..', 'public', 'firebase-sdk');

const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_TARGET_DIR;

fs.mkdirSync(targetDir, { recursive: true });
for (const file of SDK_FILES) {
  fs.copyFileSync(path.join(SOURCE_DIR, file), path.join(targetDir, file));
}
