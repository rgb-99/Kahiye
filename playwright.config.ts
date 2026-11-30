import { defineConfig } from '@playwright/test';
const port=process.env.PLAYWRIGHT_PORT??'3010';
const baseURL='http://127.0.0.1:'+port;
export default defineConfig({
  testDir:'./tests',
  testMatch:'*.spec.ts',
  use:{baseURL,channel:process.env.PLAYWRIGHT_CHANNEL||undefined},
  webServer:{command:'node server.mjs',url:baseURL+'/healthz',env:{PORT:port,HOST:'127.0.0.1'},reuseExistingServer:false},
});
