import { XCircle, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

// page for cancelled purchases, informs the user that their order has been cancelled and provides a link to return to the shop
const PurchaseCancelPage = () => {
    return (
        <div className='min-h-screen flex items-center justify-center px-4'>
            <motion.div
                initial={{ opacity: 0, y: 20}}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5}}
                className='max-w-md w-full bg-white rounded-lg shadow-xl overflow-hidden relative z-10'
                >
                    <div className='p-6 sm:p-8'>
                        <div className='flex justify-center'>
                            <XCircle className='text-orange-600 w-16 h-16 b-4' />
                        </div>
                        <h1 className='text-2xl sm:text-3xl font-bold text-center text-orange-600 mb-2'>Purchase Cancelled</h1>
                        <p className='text-gray-700 text-center mb-6'>
                            Your order has been cancelled. No charges have been made.
                        </p>
                        <div className='bg-gray-50 rounded-lg p-4 mb-6'>
                            <p className='text-sm text-gray-500 text-center'>
                                If you encountered any issue during the checkout process, please don't hesitate to contact
                                our support team
                            </p>
                        </div>
                        <div className='space-y-4'>
                            <Link
                                to={"/"}
                                className='w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-2
                                px-4 rounded-lg transition duration-300 flex items-center justify-center'
                            >
                                <ArrowLeft className='mr-2' size={18} />
                                Return to Shop
                                </Link>
                        </div>
                    </div>
                </motion.div>
        </div>
    );
};

export default PurchaseCancelPage