import api from "./client.js";

export const finesAPI = {
  list: () => api.get("/fines"),
  pay: (loanId) => api.post(`/fines/${loanId}/pay`),
};
