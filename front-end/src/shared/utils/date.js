// Ngày, tháng luôn hiện đủ hai chữ số: 05/03/1990
const DAY = { day: '2-digit', month: '2-digit', year: 'numeric' }

export const formatDay = (value) => new Date(value).toLocaleDateString('vi-VN', DAY)

export const formatDateTime = (value) =>
  new Date(value).toLocaleString('vi-VN', { ...DAY, hour: '2-digit', minute: '2-digit' })
