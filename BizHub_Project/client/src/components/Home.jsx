import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';
import AdminDashboard from './AdminDashboard';
import CustomerHome from './customer/CustomerHome';
import BusinessDashboard from './business/BusinessDashboard';

// each role has its own home page
const HOME = { admin: AdminDashboard, customer: CustomerHome, business: BusinessDashboard };

const Home = () => {
    const user = useSelector((state) => state.user.user);   // read the signed-in user
    const navigate = useNavigate();

    // whenever the user changes (e.g. sign out) check again
    useEffect(() => {
        if (!user?.email)
            navigate("/");
    }, [user, navigate])

    const RoleHome = HOME[user?.role];

    return (
        <div className='bh-page'>
            <Header showNav />
            {RoleHome && <RoleHome />}
            <Footer />
        </div>
    )
}
export default Home;
