import { useState } from 'react';
import { Alert } from 'reactstrap';
import { BsTelephone, BsEnvelope, BsGeoAlt, BsClock } from 'react-icons/bs';
import { CONTACT_INFO } from '../constants/contact';
import { StatCard } from './shared';

// UI only in this version: sample complaints and stats, nothing is read from or saved to the server
const SAMPLE_COMPLAINTS = [
    { _id: 'c1', senderRole: 'customer', createdAt: '2026-10-15', status: 'open', name: 'Salim Al-Harthy', email: 'salim.h@gmail.com',
      subject: 'Laundry order delivered two days late', message: 'I booked a wash-and-iron service for Sunday but the clothes only arrived on Tuesday evening.' },
    { _id: 'c2', senderRole: 'business', createdAt: '2026-10-14', status: 'open', name: 'Sparkle Car Wash', email: 'sparkle.carwash@gmail.com',
      subject: 'Customer did not show up for a booking', message: 'Our team drove to the customer for a 4:00 PM home car wash, but nobody was there or answered calls.' },
    { _id: 'c3', senderRole: 'customer', createdAt: '2026-10-13', status: 'open', name: 'Maryam Al-Rawahi', email: 'maryam.r@gmail.com',
      subject: 'Wrong price on a laundry listing', message: 'The listing shows 1.5 OMR per shirt but I was charged 2 OMR when the order was delivered.' },
    { _id: 'c4', senderRole: 'business', createdAt: '2026-10-12', status: 'resolved', name: 'Al Noor Laundry', email: 'alnoor.laundry@gmail.com',
      subject: 'Cannot update working hours', message: 'When I save new working hours on my business profile, the old hours come back.' },
];
const SAMPLE_STATS = { approved: 3, managed: 5 };

export const CONTACT_FIELDS = [
    { key: 'phone', label: 'PHONE', Icon: BsTelephone },
    { key: 'email', label: 'EMAIL', Icon: BsEnvelope },
    { key: 'office', label: 'OFFICE', Icon: BsGeoAlt },
    { key: 'hours', label: 'WORKING HOURS', Icon: BsClock },
];

const FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'customer', label: 'Customers' },
    { key: 'business', label: 'Businesses' },
];

const ROLE_TAG = { customer: 'Customer', business: 'Business', admin: 'Admin', guest: 'Guest' };
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const AdminContacts = () => {
    const [contactInfo, setContactInfo] = useState(CONTACT_INFO);
    const [messages, setMessages] = useState(SAMPLE_COMPLAINTS);
    const [filter, setFilter] = useState('all');
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(contactInfo);
    const [info, setInfo] = useState({ type: '', text: '' });

    const startEdit = () => { setDraft(contactInfo); setEditing(true); setInfo({ type: '', text: '' }); };

    // changes stay on this page only (not saved to the server)
    const save = () => {
        if (CONTACT_FIELDS.some(f => !draft[f.key]?.trim()))
            return setInfo({ type: 'danger', text: 'Fill in every contact field.' });
        setContactInfo(draft);
        setEditing(false);
        setInfo({ type: 'success', text: 'Contact details saved' });
    };

    const setStatus = (id, status) => setMessages(list => list.map(m => m._id === id ? { ...m, status } : m));

    const shown = messages.filter(m => filter === 'all' || m.senderRole === filter);
    const { approved, managed } = SAMPLE_STATS;
    const resolved = messages.filter(m => m.status === 'resolved').length;

    return (
        <main className='auth-main wide-main'>
            <div className='ac-grid'>
                {/* left: our contact details */}
                <div>
                    <h1 className='auth-title'>Contact Us</h1>
                    <p className='auth-text mb-3'>Your contact details, and the complaints sent by customers and businesses.</p>

                    <div className='contact-info-list'>
                        {CONTACT_FIELDS.map(({ key, label, Icon }) => (
                            <div key={key} className='about-card contact-info'>
                                <span className='about-icon'><Icon /></span>
                                <div className='flex-grow-1'>
                                    <label className='contact-label' htmlFor={`ci-${key}`}>{label}</label>
                                    {editing
                                        ? <input id={`ci-${key}`} className='form-control bh-input input-sm mb-0' value={draft[key]}
                                            onChange={e => setDraft({ ...draft, [key]: e.target.value })} />
                                        : <div className='contact-value'>{contactInfo[key]}</div>}
                                </div>
                            </div>
                        ))}
                    </div>

                    {info.text && <Alert color={info.type} className='py-2 mt-3 mb-0'>{info.text}</Alert>}
                    {editing ? (
                        <div className='d-flex gap-2 mt-3'>
                            <button className='btn bh-btn flex-grow-1' onClick={save}>Save</button>
                            <button className='btn btn-outline-secondary' onClick={() => setEditing(false)}>Cancel</button>
                        </div>
                    ) : (
                        <button className='btn bh-btn w-100 mt-3' onClick={startEdit}>Edit</button>
                    )}
                </div>

                {/* right: stats and complaints */}
                <div>
                    <div className='stat-row mb-3'>
                        <StatCard label='BUSINESSES APPROVED' value={approved} />
                        <StatCard label='USERS MANAGED' value={managed} />
                        <StatCard label='REPORTS RESOLVED' value={resolved} />
                    </div>

                    <div className='complaints'>
                        <div className='complaints-head'>
                            <h2 className='complaints-title'>Complaints</h2>
                            <div className='seg'>
                                {FILTERS.map(f => (
                                    <button key={f.key} className={'seg-btn' + (filter === f.key ? ' active' : '')} onClick={() => setFilter(f.key)}>{f.label}</button>
                                ))}
                            </div>
                        </div>

                        {!shown.length && <p className='auth-text text-center my-4 mx-auto'>No complaints here.</p>}

                        {shown.map(m => {
                            const done = m.status === 'resolved';
                            const sender = m.name;
                            return (
                                <div key={m._id} className={'complaint' + (done ? ' resolved' : '')}>
                                    <div className='complaint-top'>
                                        <span className={'role-tag role-' + m.senderRole}>{ROLE_TAG[m.senderRole] || 'Guest'}</span>
                                        <span className='complaint-date'>{day(m.createdAt)}</span>
                                    </div>
                                    <div className='complaint-subject'>{m.subject}</div>
                                    <p className='complaint-text'>{m.message}</p>
                                    <div className='complaint-foot'>
                                        <span className='complaint-from'>{sender} · <a href={`mailto:${m.email}`}>{m.email}</a></span>
                                        {done
                                            ? <button className='btn-resolved' title='Reopen' onClick={() => setStatus(m._id, 'open')}>Resolved ✓</button>
                                            : <button className='btn-small resolve-btn' onClick={() => setStatus(m._id, 'resolved')}>Mark as resolved</button>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </main>
    );
};

export default AdminContacts;
