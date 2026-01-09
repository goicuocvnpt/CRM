
import { onCall, HttpsError, CallableRequest } from "firebase-functions/v2/https";
import * as admin from "firebase-admin";

// Khởi tạo Admin SDK
admin.initializeApp();

interface CreateUserPayload {
  email: string;
  password?: string;
  name: string;
  role: string;
  groupIds?: string[];
}

interface DeleteUserPayload {
  uid: string;
}

/**
 * Helper: Kiểm tra quyền Admin (Sử dụng cú pháp V2)
 * Trong V2, 'request.auth' chứa thông tin xác thực
 */
async function assertIsAdmin(request: CallableRequest<any>) {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "Yêu cầu đăng nhập để thực hiện thao tác này."
    );
  }

  const callerUid = request.auth.uid;
  const callerDoc = await admin.firestore().collection("users")
    .doc(callerUid).get();

  if (!callerDoc.exists || callerDoc.data()?.role !== "ADMIN") {
    throw new HttpsError(
      "permission-denied",
      "Bạn không có quyền quản trị (ADMIN)."
    );
  }
}

/**
 * Function V2: Tạo User
 */
export const createUser = onCall(
  {cors: true}, // Bật CORS mặc định
  async (request: CallableRequest<CreateUserPayload>) => {
    // 1. Kiểm tra bảo mật
    await assertIsAdmin(request);

    // 2. Lấy dữ liệu từ request.data
    const { email, password, name, role, groupIds } = request.data;

    try {
      const userRecord = await admin.auth().createUser({
        email: email,
        password: password || "Vnpt@123",
        displayName: name,
      });

      await admin.firestore().collection("users").doc(userRecord.uid).set({
        id: userRecord.uid,
        email: email,
        name: name,
        role: role || "STAFF",
        isActive: true,
        groupIds: groupIds || [],
        isTwoFactorEnabled: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        success: true,
        message: "Tạo tài khoản thành công",
        uid: userRecord.uid,
      };
    } catch (error: any) {
      console.error("Lỗi tạo user:", error);
      throw new HttpsError("invalid-argument", error.message);
    }
  }
);

/**
 * Function V2: Xóa User
 */
export const deleteUser = onCall(
  {cors: true},
  async (request: CallableRequest<DeleteUserPayload>) => {
    await assertIsAdmin(request);
    const { uid } = request.data;

    try {
      await admin.auth().deleteUser(uid);
      await admin.firestore().collection("users").doc(uid).delete();
      return { success: true, message: "Đã xóa tài khoản vĩnh viễn" };
    } catch (error: any) {
      console.error("Lỗi xóa user:", error);
      throw new HttpsError("internal", error.message);
    }
  }
);
