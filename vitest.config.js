import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.{js,jsx}'],
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    coverage: {
      provider: 'v8',
      // lógica e peças reutilizáveis com cobertura total; as telas são conferidas à mão e pelos fluxos
      include: ['src/lib/**', 'src/api/client.js', 'src/components/CodigoInput.jsx', 'src/context/ThemeContext.jsx'],
      reporter: ['text'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
});
