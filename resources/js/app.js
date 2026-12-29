import './bootstrap';
import '@fontsource-variable/geist';
import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import { useTaxStore } from './store/taxStore';

async function bootstrap() {
    await useTaxStore().restoreSession();
    createApp(App).use(router).mount('#app');
}

bootstrap();
