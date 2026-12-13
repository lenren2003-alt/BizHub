import { useEffect, useState } from 'react';
import { Alert, Spinner } from 'reactstrap';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOverview, setUserStatus, deleteUser } from '../features/AdminSlice';

const TABS = ['Businesses', 'Users', 'Bookings'];
const FILTERS = ['All', 'Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'];
const ROLE_LABEL = { customer: 'CUSTOMER', business: 'BUSINESS', admin: 'ADMIN' };
const BADGE = { active: 'Active', pending: 'Pending', blocked: 'Blocked' };

const fmtDate = (d) => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
const omr = (n) => `${(n || 0).toFixed(3)} OMR`;

const StatCard = ({ label, value }) => (
    <div className='stat-card'>
        <div className='stat-label'>{label}</div>
        <div className='stat-value'>{value}</div>
    </div>
);

const Badge = ({ kind, children }) => <span className={`bh-badge badge-${kind}`}>{children}</span>;

const AdminDashboard = () => {
    const dispatch = useDispatch();
    const me = useSelector((state) => state.user.user);
    const { stats, businesses, users, bookings, isLoading, isError, message } = useSelector((state) => state.admin);
    const [tab, setTab] = useState('Businesses');
    const [filter, setFilter] = useState('All');

    useEffect(() => { dispatch(fetchOverview()); }, [dispatch]);

    const remove = (u) => {
        if (window.confirm(`Delete ${u.businessName || u.uname}? This cannot be undone.`))
            dispatch(deleteUser(u._id));
    };

    const shownBookings = bookings.filter(b => filter === 'All' || b.status === filter.toLowerCase());

    return (
        <main className='auth-main admin-main'>
            {isError && <Alert color='danger' className='py-2'>{message}</Alert>}

            <div className='stat-row'>
                <StatCard label='WAITING APPROVAL' value={stats.waiting} />
                <StatCard label='BUSINESSES' value={stats.businesses} />
                <StatCard label='COMPLETED REVENUE' value={omr(stats.revenue)} />
            </div>

            <div className='bh-tabs admin-tabs'>
                {TABS.map(t => (
                    <button key={t} className={'bh-tab' + (tab === t ? ' active' : '')} onClick={() => setTab(t)}>{t}</button>
                ))}
            </div>

            {isLoading && <div className='text-center py-4'><Spinner /></div>}

            {tab === 'Businesses' && (
                <div className='table-wrap'>
                    <table className='bh-table'>
                        <thead><tr><th>Businesses</th><th>Owners</th><th>Category</th><th>Location</th><th>Home-service</th><th>Status</th></tr></thead>
                        <tbody>
                            {businesses.map(b => (
                                <tr key={b._id}>
                                    <td><strong>{b.businessName}</strong></td>
                                    <td>{b.uname}<br /><small>{b.email}</small></td>
                                    <td>{b.businessCategory}</td>
                                    <td>{b.area}</td>
                                    <td>{b.homeServiceKm ? `${b.homeServiceKm} km` : '—'}</td>
                                    <td className='status-cell'>
                                        {b.status === 'pending' ? (<>
                                            <Badge kind='pending'>Pending</Badge>
                                            <button className='icon-btn ok' title='Approve' onClick={() => dispatch(setUserStatus({ id: b._id, status: 'active' }))}>✓</button>
                                            <button className='icon-btn no' title='Reject' onClick={() => dispatch(setUserStatus({ id: b._id, status: 'blocked' }))}>✕</button>
                                        </>) : (<>
                                            <Badge kind={b.status === 'active' ? 'active' : 'blocked'}>{b.status === 'active' ? 'Approved' : 'Blocked'}</Badge>
                                            <button className='icon-btn' title='Delete' onClick={() => remove(b)}>🗑</button>
                                        </>)}
                                    </td>
                                </tr>
                            ))}
                            {!businesses.length && <tr><td colSpan={6} className='empty'>No businesses yet</td></tr>}
                        </tbody>
                    </table>
                </div>
            )}

            {tab === 'Users' && (
                <div className='table-wrap'>
                    <table className='bh-table'>
                        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Area</th><th>Status</th></tr></thead>
                        <tbody>
                            {users.map(u => (
                                <tr key={u._id}>
                                    <td>{u.uname}<br /><small>{u.phone}</small></td>
                                    <td>{u.email}</td>
                                    <td>{ROLE_LABEL[u.role]}</td>
                                    <td>{u.area || '—'}</td>
                                    <td className='status-cell'>
                                        <Badge kind={u.status}>{BADGE[u.status]}</Badge>
                                        {u._id !== me._id && (<>
                                            <button className='icon-btn' title={u.status === 'blocked' ? 'Unblock' : 'Block'}
                                                onClick={() => dispatch(setUserStatus({ id: u._id, status: u.status === 'blocked' ? 'active' : 'blocked' }))}>
                                                {u.status === 'blocked' ? '↺' : '⛔'}
                                            </button>
                                            <button className='icon-btn' title='Delete' onClick={() => remove(u)}>🗑</button>
                                        </>)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {tab === 'Bookings' && (<>
                <div className='filter-row'>
                    {FILTERS.map(f => (
                        <button key={f} className={'filter-pill' + (filter === f ? ' active' : '')} onClick={() => setFilter(f)}>{f}</button>
                    ))}
                </div>
                <div className='table-wrap'>
                    <table className='bh-table'>
                        <thead><tr><th>#</th><th>Customer</th><th>Business</th><th>Items</th><th>Location</th><th>Date/Time</th><th>Bill</th><th>Status</th></tr></thead>
                        <tbody>
                            {shownBookings.map(b => (
                                <tr key={b._id}>
                                    <td>{b._id.slice(-4).toUpperCase()}</td>
                                    <td>{b.customer?.uname || 'Deleted user'}<br /><small>{b.customer?.phone}</small></td>
                                    <td>{b.business?.businessName || 'Deleted business'}</td>
                                    <td>{b.items}</td>
                                    <td>{b.location}</td>
                                    <td>{fmtDate(b.dateTime)}</td>
                                    <td>{omr(b.bill)}</td>
                                    <td><Badge kind={b.status}>{b.status[0].toUpperCase() + b.status.slice(1)}</Badge></td>
                                </tr>
                            ))}
                            {!shownBookings.length && <tr><td colSpan={8} className='empty'>No bookings</td></tr>}
                        </tbody>
                    </table>
                </div>
            </>)}
        </main>
    );
};

export default AdminDashboard;
