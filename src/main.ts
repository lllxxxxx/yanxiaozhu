import { createSSRApp } from "vue";
import App from "./App.vue";

export function createApp() {
  const app = createSSRApp(App);

  // 初始化微信云开发
  if (typeof wx !== 'undefined' && wx.cloud) {
    wx.cloud.init({
      // 请在微信开发者工具上方点击“云开发”按钮，进入控制台
      // 在“设置” -> “环境设置”中复制“环境 ID”填入此处
      env: '', 
      traceUser: true,
    });
  }

  return {
    app,
  };
}


