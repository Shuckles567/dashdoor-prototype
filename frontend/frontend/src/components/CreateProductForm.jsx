import {useState} from "react";
import { useProductStore } from "../stores/useProductStore";
import { motion } from "framer-motion";
import { PlusCircle, Upload, Loader } from "lucide-react";

const categories =["oak door", "fancy door", "hemlock door", "weird door", "double door", "regular door"]
// allows the creation of products by a form with fields for name, description, price, category, and an image upload option
const CreateProductForm = () => {
    const [newProduct, setNewProduct] = useState({
        name: "",
        description: "",
        price: "",
        category: "",
        image: ""
    });
    
    const { createProduct, loading } = useProductStore();
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await createProduct(newProduct);
            setNewProduct({
                name: "",
                description: "",
                price: "",
                category: "",
                image: ""
            });
        } catch{
            console.log("Error creating product");
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();

            reader.onloadend = () => {
                setNewProduct({ ...newProduct, image: reader.result });
            };
            reader.readAsDataURL(file) // base 64;
        }
    };

    return (
        <motion.div
            className='bg-white shadow-lg rounded-lg p-8 mb-8 max-w-xl mx-auto'
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
        >
            <h2 className='text-2xl font-semibold mb-6 text-orange-700'>Create New Product</h2>

            <form onSubmit={handleSubmit} className ='space-y-4'>
                <div>
                    <label htmlFor='name' className='block text-sm font-medium text-gray-700'>
                        Product Name
                    </label>
                    <input
                        type='text'
                        id='name'
                        name='name'
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        className='mt-1 block w-full bg-white border border-gray-300 rounded-md shadow-sm 
                        py-2 px-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500
                        focus:border-orange-500'
                        required
                    />
                </div>
                <div>
                    <label htmlFor='description' className='block text-sm font-medium text-gray-700'>
                        Product Description
                    </label>
                    <textarea
                        id='description'
                        name='description'
                        value={newProduct.description}
                        onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                        className='mt-1 block w-full bg-white border border-gray-300 rounded-md shadow-sm 
                        py-2 px-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500
                        focus:border-orange-500'
                        required
                    />
                </div>
                <div>
                    <label htmlFor='price' className='block text-sm font-medium text-gray-700'>
                        Price
                    </label>
                    <input
                        type='number'
                        id='price'
                        name='price'
                        value={newProduct.price}
                        onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                        className='mt-1 block w-full bg-white border border-gray-300 rounded-md shadow-sm 
                        py-2 px-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500
                        focus:border-orange-500'
                        required
                    />
                </div>
                <div>
                    <label htmlFor='category' className='block text-sm font-medium text-gray-700'>
                        Category
                    </label>
                    <select
                        id='category'
                        name='category'
                        value={newProduct.category}
                        onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                        className='mt-1 block w-full bg-white border border-gray-300 rounded-md shadow-sm 
                        py-2 px-3 text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500
                        focus:border-orange-500'
                        required
                    >
                        <option value=''>Select a Door Category</option>
                        {categories.map((category) => (
                            <option key={category} value={category}>
                                {category}
                            </option>
                        ))}
                    </select>
                </div>
            <div className='mt-1 flex items-center'>
                <input type='file' id='image' className='sr-only' accept='image/*' 
                    onChange={handleImageChange}
                />
                <label
                    htmlFor='image'
                    className='cursor-pointer bg-orange-600 py-2 px-3 border border-orange-600 rounded-md shadow-sm text-sm
                    leading-4 font-medium text-white hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2
                    focus:ring-orange-500'
                    >
                        <Upload className='h-5 w-5 inline-block mr-2' />
                        Upload Image
                    </label>
                    {newProduct.image && <span className='ml-3 text-sm text-gray-500'>Image Uploaded</span>}
            </div>
            <button
                type='submit'
                className='w-full flex justify-center py-2 px-4 border border-transparent rounded-mg shadow-sm text-sm
                font-medium text-white bg-orange-600 hover:bg-orange-700 focus:outline-none focus:ring-2
                focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50'
                disabled={loading}
                >
                    {loading ? (
                        <>
                        <Loader className='mr-2 h-5 w-5 animate-spin' aria-hidden='true' />
                        Loading...
                        </>
                    ) : (
                        <>
                            <PlusCircle className='mr-2 h-5 w-5' />
                            Create Product
                        </>
                    )}
                </button>
            </form>
        </motion.div>
        
    )
};

export default CreateProductForm;