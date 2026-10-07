import Razorpay from "razorpay";
import dotenv from "dotenv";
dotenv.config();

const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;

const razorpay = RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET
    ? new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET })
    : {
        orders: {
            create: async () => {
                throw new Error("Razorpay keys are not configured in server/.env");
            },
        },
    };

export default razorpay;
