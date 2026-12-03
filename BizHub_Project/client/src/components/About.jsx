
import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { BsPerson, BsShop, BsShieldCheck, BsBullseye } from 'react-icons/bs';
import Header from './Header';
import Footer from './Footer';

const ICONS = {
    customer: <BsPerson />,
    business: <BsShop />,
    admin: <BsShieldCheck />,
    mission: <BsBullseye />,
};

const CARDS = [
    { key: 'customer', title: 'For Customers',
      text: 'Find laundries, car washes and home services near you, book in a few taps and follow your order until it is delivered.' },
    { key: 'business', title: 'For Businesses',
      text: 'List your services, accept or reject bookings, choose the wilayats you deliver to and track your completed revenue.' },
    { key: 'admin', title: 'For Admin',
      text: 'Review and approve new businesses, manage users and keep every listing accurate and safe for customers.' },
];

const About = () => {
    const user = useSelector((state) => state.user.user);
    const navigate = useNavigate();

    useEffect(() => {
        if (!user?.email)
            navigate("/");
    }, [user, navigate]);

    return (
        <div className='bh-page'>
            <Header showNav />
            <main className='auth-main about-main'>
                <h1 className='auth-title'>About BizHub Oman</h1>

                <p className='about-intro'>
                    BizHub Oman connects small businesses with customers in their wilayat. Customers see what is close by,
                    businesses take orders and set where they deliver, and admins keep the listings trustworthy.
                </p>

                <div className='about-grid'>
                    {CARDS.map(c => (
                        <div key={c.key} className='about-card'>
                            <span className='about-icon'>
                                {ICONS[c.key]}
                            </span>

                            <h2 className='about-card-title'>{c.title}</h2>
                            <p className='about-card-text'>{c.text}</p>
                        </div>
                    ))}
                </div>

                <div className='about-card about-mission'>
                    <span className='about-icon'>
                        {ICONS.mission}
                    </span>

                    <div>
                        <h2 className='about-card-title'>Our Mission</h2>
                        <p className='about-card-text mb-0'>
                            To help Omani small businesses grow by making it simple for local customers to find them, book them and trust them.
                        </p>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    )
}

export default About;
