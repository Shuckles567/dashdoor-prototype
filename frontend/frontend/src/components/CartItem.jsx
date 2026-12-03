import { Minus, Plus, Trash } from "lucide-react";
import { useCartStore } from "../stores/useCartStore";

const CartItem = ({ item }) => {
    const { removeFromCart, updateQuantity } = useCartStore();

    // displays a single item in the shopping cart with options to update quantity and remove the item
    return (
        <div className='rounded-lg border p-4 shadow-sm border-gray-200 bg-white md:p-6'>
            <div className='space-y-4 md:flex md:items-center md:justify-between md:gap-6 md:space-y-0'>
                <div className='shrink-0 md:order-1'>
                    <img className='h-20 md:h-32 rounded object-cover' src={item.image} />
                </div>
                <label className='sr-only'>Choose Quantity:</label>

                <div className='flex items-center justify-between md:order-3 md:justify-end'>
                <div className='flex items-center gap-2'>
                    <button
                        className='inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-orange-600
                        bg-orange-600 text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-orange-500'
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        >
                        <Minus className='text-white' />
                        </button>
                        <p>{item.quantity}</p>
                        <button
                            className='inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-orange-600
                            bg-orange-600 text-white hover:bg-orange-700 focus:outline-none 
                            focus:ring-2 focus:ring-orange-500'
                            onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        >
                            <Plus className='text-white'

                            />
                        </button>
                    </div>

                    <div className='text-end md:order-4 md:w-32'>
                        <p className='text-base font-bold text-orange-600'>${item.price}</p>
                    </div>
                </div>
                
            <div className='w-full min-w-o flex-1 space-y-4 md:ordder-2 md:max-w-md'>
                <p className='text-base font-medium text-gray-900 hover:text-orange-600 hover:underline'>
                    {item.name}
                </p>
                <p className='text-sm text-gray-500'>{item.description}</p>
                
                <div className='flex items-center gap-4'>
                <button
                    className='inline-flex items-center text-sm font-medium text-orange-600 
                    hover:text-orange-700 hover:underline'
                    onClick={() => removeFromCart(item._id)}
                    >
                        <Trash />
                    </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
export default CartItem;