// configuracion de jest, las pruebas estan en la carpeta tests
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/setup.ts'],
  // la primera vez se descarga mongo y tarda
  testTimeout: 60000,
};
