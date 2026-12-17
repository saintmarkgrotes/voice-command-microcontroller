import { request } from "./transport";

export const fetchHomePlan = () => request({ method: "get", url: "/api/home-plan" });
export const refreshHomePlan = () => request({ method: "post", url: "/api/home-plan/refresh" });
export const createCheckout = () => request({ method: "post", url: "/api/home-plan/checkout" });
export const registerHomeDevice = (data) => request({ method: "post", url: "/api/home-devices", data });
export const simulateHomeDevice = (phrase) => request({ method: "post", url: "/api/home-devices/simulate", data: { phrase } });
