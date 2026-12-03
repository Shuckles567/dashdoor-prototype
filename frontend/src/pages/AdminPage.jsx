import { ShoppingBasket, PlusCircle, BarChart } from "lucide-react";
import { useState, useEffect } from "react";
import { useProductStore } from "../stores/useProductStore";
import CreateProductForm from "../components/CreateProductForm";
import ProductsList from "../components/ProductsList";
import AnalyticsTab from "../components/AnalyticsTab";
import { motion } from "framer-motion";


// admin page, has admin features for managing products and viewing analytics
const tabs = [
    {id: "create", label: "Create Product", icon: PlusCircle },
    {id: "products", label: "Products", icon: ShoppingBasket },
    {id: "analytics", label: "Analytics", icon: BarChart },
]

const AdminPage = () => {
    const [activeTab, setActiveTab] = useState("create");
    const { fetchAllProducts } = useProductStore();

    useEffect(() => {
        fetchAllProducts();
    }, [fetchAllProducts]);

    return (
        <div className='min-h-screen relative overflow-hidden'>
            <div className='relative z-10 container mx-auto px-4 py-16'>
                <motion.h1
                    className='text-4xl font-bold mb-8 text-orange-600 text-center'
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                >
                    Admin Dashboard
                </motion.h1>
                
                <div className='flex justify-center mb-8'>
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center px-4 py-2 mx-2 rounded-md transition-colors duration-200 ${
                                activeTab === tab.id 
                                    ? 'bg-orange-600 text-white' 
                                    : 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                            }`}
                        >
                            <tab.icon className="inline-block mr-2" />
                            {tab.label}
                        </button>
                    ))}
                </div>
                {activeTab === "create" && <CreateProductForm />}
                {activeTab === "products" && <ProductsList />}
                {activeTab === "analytics" && <AnalyticsTab />}
            </div>
        </div>
    )
}

export default AdminPage;