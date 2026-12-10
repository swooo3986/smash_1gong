import { defineConfig } from 'vite';

// 상대 경로라서 어느 정적 호스팅의 어느 하위 폴더에 올려도 동작한다
export default defineConfig({ base: './' });
