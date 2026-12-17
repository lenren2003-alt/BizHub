import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {Alert,Spinner} from 'reactstrap';
import {Badge} from './shared';
import {fetchMine} from '../features/MessageSlice';

const FILTERS=[
    {key:'all',label:'All'},
    {key:'open',label:'Pending'},
    {key:'resolved',label:'Resolved'},
];
const KIND_LABEL={complaint:'Complaint',question:'Question',suggestion:'Suggestion'};
const day=(d)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});

// the complaints, questions and suggestions I sent. The status is the one the admin sets.
// "open" in the database is shown as "Pending".
const MyMessages=()=>{
    const dispatch=useDispatch();
    const {mine,mineLoading,mineError}=useSelector((state)=>state.contact);
    const [filter,setFilter]=useState('all');

    useEffect(()=>{
        dispatch(fetchMine());
    },[dispatch]);

    const shown=mine.filter((m)=>filter==='all'||m.status===filter);

    return(
        <section className='complaints mt-4'>
            <div className='complaints-head'>
                <h2 className='complaints-title'>My messages</h2>
                <div className='seg'>
                    {FILTERS.map((f)=>(
                        <button key={f.key} type='button' className={'seg-btn'+(filter===f.key?' active':'')} onClick={()=>setFilter(f.key)}>{f.label}</button>
                    ))}
                </div>
            </div>

            {mineLoading&&<div className='text-center my-4'><Spinner size='sm'/></div>}
            {mineError&&<Alert color='danger' className='py-2'>{mineError}</Alert>}
            {!mineLoading&&!mineError&&!shown.length&&(
                <p className='auth-text text-center my-4 mx-auto'>
                    {mine.length?`No ${filter==='open'?'pending':filter} messages.`:"You haven't sent any messages yet."}
                </p>
            )}

            {shown.map((m)=>{
                const done=m.status==='resolved';
                return(
                    <div key={m._id} className={'complaint'+(done?' resolved':'')}>
                        <div className='complaint-top'>
                            <span className='role-tag role-customer'>{KIND_LABEL[m.kind]||'Complaint'}</span>
                            <span className='complaint-date'>{day(m.createdAt)}</span>
                        </div>
                        <div className='complaint-subject'>{m.subject}</div>
                        <p className='complaint-text'>{m.message}</p>
                        <div className='complaint-foot'>
                            <Badge kind={done?'completed':'pending'}>{done?'Resolved ✓':'Pending'}</Badge>
                        </div>
                    </div>
                );
            })}
        </section>
    );
};

export default MyMessages;
