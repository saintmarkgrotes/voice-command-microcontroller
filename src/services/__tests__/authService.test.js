import { updatePassword } from "../authService";
import { request } from "../../api/transport";

jest.mock("../../api/transport", () => ({ request: jest.fn() }));

beforeEach(() => request.mockReset());

test("sends all password fields without trimming", async () => {
  request.mockResolvedValue({ success: true });
  await updatePassword(" old password ", " new password ", " new password ");
  expect(request).toHaveBeenCalledWith({
    method: "post", url: "/api/auth/password",
    data: { current_password: " old password ", new_password: " new password ", confirm_password: " new password " },
  });
});

test.each([
  ["", "new password", "new password"],
  ["a".repeat(129), "new password", "new password"],
  ["old password", "short", "short"],
  ["old password", "a".repeat(129), "a".repeat(129)],
  ["old password", "new password", "different"],
  ["old password", "old password", "old password"],
])("rejects invalid password fields before sending", async (current, next, confirmation) => {
  await expect(updatePassword(current, next, confirmation)).rejects.toMatchObject({ code: "PASSWORD_VALIDATION" });
  expect(request).not.toHaveBeenCalled();
});

test.each([null, {}, { success: false }])("rejects an invalid success response", async (body) => {
  request.mockResolvedValue(body);
  await expect(updatePassword("old password", "new password", "new password")).rejects.toMatchObject({ code: "UNEXPECTED_RESPONSE" });
});

test("propagates backend errors", async () => {
  request.mockRejectedValue({ code: "INVALID_CURRENT_PASSWORD" });
  await expect(updatePassword("old password", "new password", "new password")).rejects.toMatchObject({ code: "INVALID_CURRENT_PASSWORD" });
});
