import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import FindService from './FindService';
import MyBookings from './MyBookings';

const TABS = ['Find Service', 'My Bookings'];

const CustomerHome = () => {
    // the booking page sends us back here with the "My Bookings" tab open
    const location = useLocation();
    const [tab, setTab] = useState(location.state?.tab || 'Find Service');

    return (
        <main className='auth-main wide-main'>
            <div className='bh-tabs page-tabs'>
                {TABS.map(t => (
                    <button key={t} className={'bh-tab' + (tab === t ? ' active' : '')} onClick={() => setTab(t)}>{t}</button>
                ))}
            </div>
            {tab === 'Find Service' ? <FindService /> : <MyBookings />}
        </main>
    );
};

export default CustomerHome;
