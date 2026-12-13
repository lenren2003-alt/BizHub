import { FaMugHot, FaCar } from 'react-icons/fa';
import { MdLocalLaundryService, MdCleaningServices } from 'react-icons/md';
import { BsShop } from 'react-icons/bs';

const LOGOS = {
    "Coffee Shop": FaMugHot,
    "Car Wash": FaCar,
    "Laundry": MdLocalLaundryService,
    "Home Cleaning": MdCleaningServices,
};

// category icon used as the business logo
export const BusinessLogo = ({ category, size = 34 }) => {
    const Icon = LOGOS[category] || BsShop;
    return <Icon size={size} className='biz-logo-icon' aria-hidden='true' />;
};

export const Badge = ({ kind, children }) => <span className={`bh-badge badge-${kind}`}>{children}</span>;

export const StatCard = ({ label, value }) => (
    <div className='stat-card stat-card-orange'>
        <div className='stat-label'>{label}</div>
        <div className='stat-value'>{value}</div>
    </div>
);

export const omr = (n) => `${(n || 0).toFixed(3)} OMR`;
export const fmtDate = (d) => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
export const capital = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);
export const shortId = (id = '') => id.slice(-4).toUpperCase();
