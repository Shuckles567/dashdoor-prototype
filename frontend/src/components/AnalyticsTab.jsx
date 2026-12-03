import {motion} from "framer-motion";
import { useState, useEffect } from "react";
import axios from "../lib/axios";
import { Users, Package, ShoppingCart, DollarSign } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";


// displays the analytics of users, products, sales, and revenue in a tabular and graphical format
const AnalyticsTab = () => {
    const [anaylticsData, setAnaylticsData] = useState({
        users: 0,
        products: 0,
        totalSales: 0,
        totalRevenue: 0,
    });
    const [isLoading, setIsLoading] = useState(true);
    const [dailySalesData, setDailySalesData] = useState([])

    useEffect(() => {
        const fetchAnaylticsData = async () => {
            try {
                const response = await axios.get("anayltics");
                setAnaylticsData(response.data.anaylticsData);
                setDailySalesData(response.data.setDailySalesData);
            } catch (error) {
                console.error("Error fetchign anayltics data:", error);
            } finally {    
                setIsLoading(false);
            }
        };
    fetchAnaylticsData();
}, []);

if (isLoading) {
    return <div>Loading...</div>
}

return (
    <div className='max-w-7xl mx-auto px-4 m:px-6 lg:px-8'>
        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grd-cols-4 gap-6 mb-8'>
            <AnaylticsCard
                title='Total Users'
                value={anaylticsData.users.toLocaleString()}
                icon={Users}
                color='from-orange-500 to-orange-700'
            />
            <AnaylticsCard
                title='Total Products'
                value={anaylticsData.products.toLocaleString()}
                icon={Package}
                color='from-orange-500 to-orange-700'
            />
            <AnaylticsCard
                title='Total Sales'
                value={anaylticsData.totalSales.toLocaleString()}
                icon={ShoppingCart}
                color='from-orange-500 to-orange-700'
            />
            <AnaylticsCard
                title='Total Revenue'
                value={'$${anaylticsData.totalReveue.toLocaleString()'}
                icon={DollarSign}
                color='from-orange-500 to-orange-700'
            />
        </div>
        <motion.div
            className='bg-white rounded-lg p-6 shadow-lg'
            inital={{ opacity: 0, y: 20}}
            animae={{ opacity: 1, y: 0}}
            transition={{ duration: 0.5, delay: 0.25 }}
            >
                <ResponsiveContainer width='100%' height={400}>
                    <LineChart data={dailySalesdata}>
                        <CartesianGrid strokeDasharray='3 3' />
                        <XAxis dataKey='name' stroke='#9CA3AF' />
                        <YAxis yAxisId='left' stroke='#9CA3AF' />
                        <XAxis xAxisId='right' stroke='#9CA3AF' />
                        <Tooltip />
                        <Legend />
                        <Line
                            yAxisId='left'
                            type='monotone'
                            dataKey='sales'
                            stroke='#F97316'
                            activeDo={{ r:8 }}
                            name='Sales'
                        />
                        <Line
                            yAxisId='right'
                            type='monotone'
                            dataKey='revenue'
                            stroke='#64748B'
                            activeDo={{ r:8 }}
                            name='Revenue'
                        />
                    </LineChart>
                </ResponsiveContainer>
            </motion.div>
    </div>
    );
};
export default AnalyticsTab;

const AnaylticsCard = ({ title, value, icon: Icon, color }) => {
    <motion.div
        className={'bg-white rounded-lg p-6 shadow-lg overflow-hidden relative ${color}'}
        initial={{ opacity: 0, y: 20}}
        animate={{ opacity: 1, y: 0}}
        transition={{ duration: 0.5 }}
    >
        <div className='flex justify-between items-center'>
            <div className='z-10'>
                <p className='text-orange-700 text-sm mb-1 font-semibold'>{title}</p>
                <h3 className='text-gray-900 text-3xl font-bold'>{value}</h3>
            </div>
        </div>
        <div className='absolute inset-0 bg-gradient-to-br from-orange-500 to-orange-700 opacity-30' />
        <div className='absolute -bottom-4 -right-4 text-orange-700 opacity-50'>
            <Icon className='h-32 w-32' />
        </div>
    </motion.div>
}