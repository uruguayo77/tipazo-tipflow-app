import fs from 'fs';
import path from 'path';

function splitGeoJson(filePath, chunkSize = 50) {
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  const features = data.features;
  const chunks = [];
  for (let i = 0; i < features.length; i += chunkSize) {
    chunks.push(features.slice(i, i + chunkSize));
  }
  return chunks;
}

// Экспорт для дальнейшего использования
module.exports = { splitGeoJson };