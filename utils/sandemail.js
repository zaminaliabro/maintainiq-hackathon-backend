import { Resend } from "resend";

// Resend client ko function ke andar banate hain (lazy init),
// taake ye tabhi banay jab env vars pehle se load ho chuke hon
export const sendOtpEmail = async (toEmail, otp) => {
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);

    const { data, error } = await resend.emails.send({
      from: process.env.EMAIL_FROM,
      to: toEmail,
      subject: "Aapka OTP Code",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color:#111;">Email Verification</h2>
          <p style="color:#555; font-size:14px;">Apna signup complete karne ke liye neeche diya gaya OTP use karein:</p>
          <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; text-align:center; margin: 24px 0; color:#6c5ce7;">
            ${otp}
          </div>
          <p style="color:#999; font-size:12px;">Ye code 10 minute mein expire ho jayega. Agar aapne ye request nahi ki, is email ko ignore kar dein.</p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend error:", error);
      throw new Error("Email send nahi ho saka");
    }

    return data;
  } catch (err) {
    console.error("sendOtpEmail error:", err.message);
    throw err;
  }
};

// 6-digit random OTP generate karta hai
export const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};
