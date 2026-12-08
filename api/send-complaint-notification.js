

const admin = require("firebase-admin");

const ADMIN_UID = "eIMazPmv4NNrAHeOeF8qLm4I4fr1";

const ALLOWED_ORIGINS = [
  "https://skkgnteam.in",
  "https://www.skkgnteam.in"
];

function setCors(req, res) {
  const origin = req.headers.origin;

  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  res.setHeader("Vary", "Origin");
}

function initializeFirebase() {
  if (!admin.apps.length) {
    const serviceAccountText =
      process.env.FIREBASE_SERVICE_ACCOUNT;

    if (!serviceAccountText) {
      throw new Error("Firebase service account is missing");
    }

    const serviceAccount = JSON.parse(serviceAccountText);

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }

  return admin;
}

module.exports = async (req, res) => {
  setCors(req, res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const firebase = initializeFirebase();

    // Verify admin login
    const authHeader = req.headers.authorization || "";
    const idToken = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7)
      : "";

    if (!idToken) {
      return res.status(401).json({
        error: "Admin authentication required"
      });
    }

    const decodedToken =
      await firebase.auth().verifyIdToken(idToken);

    if (decodedToken.uid !== ADMIN_UID) {
      return res.status(403).json({
        error: "Access denied"
      });
    }

    const {
      complaintId,
      title,
      message
    } = req.body || {};

    const cleanId = String(complaintId || "").trim();
    const cleanTitle = String(title || "").trim();
    const cleanMessage = String(message || "").trim();

    if (
      !cleanId ||
      !cleanTitle ||
      !cleanMessage ||
      cleanId.length > 100 ||
      cleanTitle.length > 100 ||
      cleanMessage.length > 300
    ) {
      return res.status(400).json({
        error: "Invalid notification details"
      });
    }

    const db = firebase.firestore();

    // Find the customer's registered FCM token
    const tokenDoc = await db
      .collection("complaintPushTokens")
      .doc(cleanId)
      .get();

    if (!tokenDoc.exists || !tokenDoc.data().fcmToken) {
      return res.status(404).json({
        error: "Customer has not enabled notifications"
      });
    }

    const fcmToken = tokenDoc.data().fcmToken;

    // Send notification
    const result = await firebase.messaging().send({
      token: fcmToken,

      notification: {
        title: cleanTitle,
        body: cleanMessage
      },

      data: {
        complaintId: cleanId,
        url: "https://skkgnteam.in/"
      },

      webpush: {
        notification: {
          icon: "https://skkgnteam.in/Logo.jpg"
        },
        fcmOptions: {
          link: "https://skkgnteam.in/"
        }
      }
    });

    return res.status(200).json({
      ok: true,
      message: "Notification sent",
      messageId: result
    });

  } catch (error) {
    console.error("Complaint notification error:", error);

    if (
      error.code === "auth/id-token-expired" ||
      error.code === "auth/argument-error" ||
      error.code === "auth/invalid-id-token"
    ) {
      return res.status(401).json({
        error: "Admin session expired. Login again."
      });
    }

    return res.status(500).json({
      error: "Could not send notification"
    });
  }
};
