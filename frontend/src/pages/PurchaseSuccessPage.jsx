import { CheckCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { axiosInstance } from ../api/axiosInstance";
import { Confetti } from "react-confetti";
import { HandHeart, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useCartStore } from "../stores/useCartStore";

// opposite of purchase cancel, tells the user their order is successful and provides a link to continue shopping
const PurchaseSuccessPage = () => {
    const [isProcessing, setIsProcessing] = useState(true);
    const {clearCart} = useCartStore();
    const [error, setError] = useState(null);

    useEffect(() => {

const handleCheckoutSuccess = async (sessionId) => {
    try {
        await axiosInstance.post('/payments/checkout-sucess', {
            sessionId
        })
        clearCart()
    } catch (error) {
        console.log(error)
    }
}

    const sessionId = new URLSearchParams(window.location.search).get('session-id');
    if (sessionId) {
        handleCheckoutSuccess(sessionId)
    } else {
        setIsProcessing(false)
        setError("No session ID found in the URL")
    }
    },[clearCart])
    
    if(isProcessing) return "Processing...";

    if(error) return 'Error: ${error}';

    return ( 
        <div className='h-screen flex items-center justify-center px-4'>
            <Confetti
                width={
                    window.innerWidth
                }
                height={
                    window.innerHeight
                }
                gravity={0.1}
                style={{zIndex:99}}
                numberOfPieces={700}
                recycle={false}
                />

                
            <div className='max-w-md w-full bg-white rounded-lg shadow-xl overflow-hidden relative z-10'>
                <div className='p-6 sm:p-8'>
                    <div className='flex justify-center'>
                        <CheckCircle className='text-orange-600 w-16 h-16 mb-4' />
                    </div>
                    <h1 className='text-2xl sm:text-3xl font-bold text-center text-orange-600 mb-2'>
                        Purchase Successful!
                    </h1>

                    <p className='text-gray-700 text-center mb-2'>
                        Thank you for your order. {"We're"} processing it now.
                    </p>
                    <p className='text-orange-600 text-center text-sm mb-6'>
                        Check your email for order details and updates.
                    </p>
                    <div className='bg-gray-50 rounded-lg p-4 mb-6'>
                        <span className='text-sm text-gray-500'>Order number</span>
                        <span className='tex-sm font-semibold text-orange-600'>#12345</span>
                    </div>

                    <div className='flex items-center justify-between'>
                        <span className='text-sm text-gray-500'>Estimated Delivery</span>
                        <span className='text-sm font-semibold text-orange-600'>3-5 Business Days</span>
                    </div>
                </div>

                <div className='space-y-4'>
                    <button className='w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded
                    transition duration-300 flex items-center justify-center'>
                        <HandHeart className='mr-2' size={18} />
                        Thanks for trusting us!
                    </button>
                    <Link
                        to={"/"}
                    className='w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded
                    transition duraton-300 flex items-center justify-center'>
                        Continue Shopping
                        <ArrowRight className='ml-2' size={18} />
                        </Link>
                </div>
            </div>
        </div>
    );
};
export default PurchaseSuccessPage;
