import type { PromptAttachment } from '../types';

const TEXT_EXTENSIONS = new Set([
  'txt',
  'md',
  'csv',
  'json',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'java',
  'c',
  'cpp',
  'h',
  'cs',
  'go',
  'rs',
  'html',
  'css',
  'scss',
  'xml',
  'yaml',
  'yml',
  'sql',
  'sh',
  'dart',
]);

const MAX_FILE_BYTES = 12 * 1024 * 1024;

function isTextFile(file: File): boolean {
  if (file.type.startsWith('text/')) return true;
  if (file.type === 'application/json' || file.type === 'application/xml') return true;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return TEXT_EXTENSIONS.has(ext);
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function readAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsText(file);
  });
}

export async function fileToPromptAttachment(file: File): Promise<PromptAttachment> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`${file.name} is larger than 12 MB.`);
  }

  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  if (isTextFile(file)) {
    const textContent = (await readAsText(file)).slice(0, 24000);
    return {
      id,
      name: file.name,
      mimeType: file.type || 'text/plain',
      size: file.size,
      textContent,
    };
  }

  const dataUrl = await readAsDataUrl(file);
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
  const mimeType =
    file.type ||
    (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream');

  return {
    id,
    name: file.name,
    mimeType,
    size: file.size,
    dataBase64: base64,
    previewUrl: mimeType.startsWith('image/') ? dataUrl : undefined,
  };
}

export function dataUrlToPromptAttachment(
  dataUrl: string,
  name = 'camera-capture.jpg',
): PromptAttachment | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const header = dataUrl.slice(0, commaIdx);
  const mimeMatch = header.match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch?.[1] || 'image/jpeg';
  const dataBase64 = dataUrl.slice(commaIdx + 1);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    mimeType,
    size: Math.round((dataBase64.length * 3) / 4),
    dataBase64,
    previewUrl: dataUrl,
  };
}
