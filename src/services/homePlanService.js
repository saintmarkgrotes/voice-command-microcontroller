import { createCheckout, fetchHomePlan, refreshHomePlan, registerHomeDevice } from "../api/homePlan";

function plan(body) {
  const value = body?.plan;
  if (body?.success !== true || typeof value?.unlimited !== "boolean" ||
      !Array.isArray(value.devices) || value.price_centavos !== 9900 || value.currency !== "PHP" ||
      value.device_limit !== (value.unlimited ? null : 4)) {
    throw new Error("Unable to load your home plan. Please try again.");
  }
  return value;
}

export const getHomePlan = async () => plan(await fetchHomePlan());
export const checkPayment = async () => plan(await refreshHomePlan());
export const addHomeDevice = async (name, kind) => plan(await registerHomeDevice({ name, kind }));
export async function startCheckout() {
  const body = await createCheckout();
  if (body?.success !== true || !/^https:\/\/checkout\.paymongo\.com\//.test(body.checkout_url)) {
    throw new Error("Unable to open secure checkout. Please try again.");
  }
  return body.checkout_url;
}
