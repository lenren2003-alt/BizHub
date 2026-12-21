import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {Alert} from 'reactstrap';
import {BsTelephone,BsEnvelope,BsGeoAlt,BsClock} from 'react-icons/bs';
import {CONTACT_INFO} from '../constants/contact';
import {StatCard} from './shared';
import {fetchComplaints,setComplaintStatus} from '../features/MessageSlice';

// UI only in this version: the two counters below are sample numbers (complaints come from the server)
const SAMPLE_STATS={approved:3,managed:5};

export const CONTACT_FIELDS=[
    {key:'phone',label:'PHONE',Icon:BsTelephone},
    {key:'email',label:'EMAIL',Icon:BsEnvelope},
    {key:'office',label:'OFFICE',Icon:BsGeoAlt},
    {key:'hours',label:'WORKING HOURS',Icon:BsClock},
];

const FILTERS=[
    {key:'all',label:'All'},
    {key:'customer',label:'Customers'},
    {key:'business',label:'Businesses'},
];

const ROLE_TAG={customer:'Customer',business:'Business',admin:'Admin',guest:'Guest'};
const KIND_LABEL={complaint:'Complaint',question:'Question',suggestion:'Suggestion'};
const day=(d)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});

const AdminContacts=()=>{
    const [contactInfo,setContactInfo]=useState(CONTACT_INFO);
    const dispatch=useDispatch();
    const {complaints,isLoading}=useSelector((state)=>state.contact);
    const [filter,setFilter]=useState('all');
    const [editing,setEditing]=useState(false);
    const [draft,setDraft]=useState(contactInfo);
    const [info,setInfo]=useState({type:'',text:''});

    // load the real complaints sent by customers and businesses
    useEffect(()=>{
        dispatch(fetchComplaints()).unwrap().catch((error)=>setInfo({type:'danger',text:error}));
    },[dispatch])

    const startEdit=()=>{
        setDraft(contactInfo);
        setEditing(true);
        setInfo({type:'',text:''});
    };

    // changes stay on this page only (not saved to the server)
    const save=()=>{
        if(CONTACT_FIELDS.some((f)=>!draft[f.key]?.trim()))
            return setInfo({type:'danger',text:'Fill in every contact field.'});
        setContactInfo(draft);
        setEditing(false);
        setInfo({type:'success',text:'Contact details saved'});
    };

    // saved on the server, so it is still resolved after a refresh
    const setStatus=(id,status)=>
        dispatch(setComplaintStatus({id,status})).unwrap().catch((error)=>setInfo({type:'danger',text:error}));

    const shown=complaints.filter((m)=>filter==='all'||m.senderRole===filter);
    const {approved,managed}=SAMPLE_STATS;
    const resolved=complaints.filter((m)=>m.status==='resolved').length;

    return(
        <main className='auth-main wide-main'>
            <div className='ac-grid'>
                {/* left: our contact details */}
                <div>
                    <h1 className='auth-title'>Contact Us</h1>
                    <p className='auth-text mb-3'>Your contact details, and the complaints sent by customers and businesses.</p>

                    <div className='contact-info-list'>
                        {CONTACT_FIELDS.map(({key,label,Icon})=>(
                            <div key={key} className='about-card contact-info'>
                                <span className='about-icon'><Icon/></span>
                                <div className='flex-grow-1'>
                                    <label className='contact-label' htmlFor={`ci-${key}`}>{label}</label>
                                    {editing
                                        ?<input id={`ci-${key}`} className='form-control bh-input input-sm mb-0' value={draft[key]}
                                            onChange={(e)=>setDraft({...draft,[key]:e.target.value})}/>
                                        :<div className='contact-value'>{contactInfo[key]}</div>}
                                </div>
                            </div>
                        ))}
                    </div>

                    {info.text&&<Alert color={info.type} className='py-2 mt-3 mb-0'>{info.text}</Alert>}
                    {editing?(
                        <div className='d-flex gap-2 mt-3'>
                            <button className='btn bh-btn flex-grow-1' onClick={save}>Save</button>
                            <button className='btn btn-outline-secondary' onClick={()=>setEditing(false)}>Cancel</button>
                        </div>
                    ):(
                        <button className='btn bh-btn w-100 mt-3' onClick={startEdit}>Edit</button>
                    )}
                </div>

                {/* right: stats and complaints */}
                <div>
                    <div className='stat-row mb-3'>
                        <StatCard label='BUSINESSES APPROVED' value={approved}/>
                        <StatCard label='USERS MANAGED' value={managed}/>
                        <StatCard label='REPORTS RESOLVED' value={resolved}/>
                    </div>

                    <div className='complaints'>
                        <div className='complaints-head'>
                            <h2 className='complaints-title'>Complaints</h2>
                            <div className='seg'>
                                {FILTERS.map((f)=>(
                                    <button key={f.key} className={'seg-btn'+(filter===f.key?' active':'')} onClick={()=>setFilter(f.key)}>{f.label}</button>
                                ))}
                            </div>
                        </div>

                        {!isLoading&&!shown.length&&<p className='auth-text text-center my-4 mx-auto'>No complaints here.</p>}

                        {shown.map((m)=>{
                            const done=m.status==='resolved';
                            const sender=m.name;
                            return(
                                <div key={m._id} className={'complaint'+(done?' resolved':'')}>
                                    <div className='complaint-top'>
                                        <span className={'role-tag role-'+m.senderRole}>{ROLE_TAG[m.senderRole]||'Guest'}</span>
                                        <span className='complaint-date'>{KIND_LABEL[m.kind]||'Complaint'} · {day(m.createdAt)}</span>
                                    </div>
                                    <div className='complaint-subject'>{m.subject}</div>
                                    <p className='complaint-text'>{m.message}</p>
                                    <div className='complaint-foot'>
                                        <span className='complaint-from'>{sender} · <a href={`mailto:${m.email}`}>{m.email}</a></span>
                                        {done
                                            ?<button className='btn-resolved' title='Reopen' onClick={()=>setStatus(m._id,'open')}>Resolved ✓</button>
                                            :<button className='btn-small resolve-btn' onClick={()=>setStatus(m._id,'resolved')}>Mark as resolved</button>}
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
