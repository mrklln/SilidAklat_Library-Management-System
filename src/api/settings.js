import api from "./client.js";

export const settingsAPI = {
  get: () => api.get("/settings"),
};
