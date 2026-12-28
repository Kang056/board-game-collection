/**
 * 應用程式進入點：集中載入本地離線字型、全站設計系統樣式與 Vue Router
 * 所有字型、樣式與框架均打包自本地 node_modules，零外部 CDN 依賴。
 */
import '@fontsource/noto-serif-tc/400.css';
import '@fontsource/noto-serif-tc/700.css';
import './styles/tokens.css';
import './styles/components.css';
import './styles/motion.css';
import './styles/print.css';

import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';

createApp(App).use(router).mount('#app');
