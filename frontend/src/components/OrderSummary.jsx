import {motion} from "framer-motion";
import { useCartStore } from "../stores/useCartStore";
import { Link } from "react-router-dom";
import { MoveRight } from "lucide-react";
import { loadstripe } from "@stripe/stripe-js";
import axios from "../lib/axios";

const stripePromise = loadstripe(); // put your Stripe publishable key between the parentheses

const OrderSummary = () => {
    const {total, subtotal, coupon, isCouponApplied, cart } = useCartStore;

    const savings = subtotal - total;
    const formattedSubtotal = subtotal.toFixed(2);
    const formattedTotal = total.toFixed(2);
    const formattedSavings = savings.toFixed(2);

    const handlePayment = async() => {
        const stripe = await stripePromise;
        await axios.post("/payments/create-checkout-session", {
            products: cart,
            couponCode: coupon ? coupon.code : null,
        });

        const session = res.data;
        const result = await stripe.redirectToCheckout({
            sessionId: session.id,
        });

        if (result.error) {
            console.error("Error:", result.error);
        }
    };

    return (
    <motion.div
    className='space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm sm:p-6'
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5 }}
    >
        <p className='text-xl font-semibold text-orange-600'>Order summary</p>

        <div className='space-y-4'>
            <div className='space-y-2'>
             <dl className='flex items-center justify-between gap-4'>
                <dt classame='text-base font-normal text-gray-700'>Original price</dt>
                <dd className='text-base font-medium text-gray-900'>${formattedSubtotal}</dd>
             </dl>

            {savings > 0 && (
                <dl className='flex items-center justify-between gap-4'>
                    <dt className='text-base font-normal text-gray-700'>Savings</dt>
                    <dd className='text-base font-medium text-orange-600'>-${formattedSavings}</dd>
                </dl>
            )}

            {coupon && isCouponApplied && (
                <dl className='flex items-center justify-between gap-4'>
                    <dt classame='text-base font-normal text-gray-700'>Coupon ({coupon.code})</dt>
                    <dd className='text-base font-medium text-orange-600'>${coupon.discountPercentage}%</dd>
                </dl>
            )}
                <dl className='flex items-center justify-between gap-4'>
                    <dt classame='text-base font-bold text-gray-900'>Total</dt>
                    <dd className='text-base font-bold text-orange-600'>${formattedTotal}</dd>
                </dl>
            </div>

            <motion.button
                className='flex w-full items-center justify-center rounded-lg bg-orange-600 px-5 py-2.5 text-sm
                font-medium text-white hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-300'
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handlePayment}
                >
                    Proceed to Checkout
                </motion.button>

                    <div className='flex items-center justify-center gap-2'>
                        <span className='text-sm font-normal text-gray-500'>or</span>
                        <Link
                            to='/'
                            className='inline-flex items-center gap-2 text-sm font-medium text-orange-600 underline
                            hover:text-orange-700 hover:no-underlne'
                            >
                                Continue Shopping
                                <MoveRight size={16} />
                            </Link>
                    </div>
            </div>
        </motion.div>
    );
};
export default OrderSummary;