import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {useLocation} from 'react-router-dom';
import {Alert,Spinner} from 'reactstrap';
import {BsCheckCircleFill,BsXCircleFill} from 'react-icons/bs';
import {fetchMyBookings,setBookingStatus,saveServices} from '../../features/BookingSlice';
import {Badge,StatCard,omr,fmtDate,capital,shortId} from '../shared';
import {ReviewList} from '../Reviews';

const TABS=['Orders','Manage Services','Reviews'];
const EMPTY={name:'',unit:'',price:'',description:''};

const Orders=()=>{
    const {bookings,isLoading}=useSelector((state)=>state.booking);
    const dispatch=useDispatch();
    const set=(id,status)=>dispatch(setBookingStatus({id,status}));

    return(
        <div className='table-wrap table-rounded'>
            <table className='bh-table'>
                <thead><tr><th>#</th><th>Customer</th><th>Items</th><th>Location</th><th>Date/Time</th><th>Bill</th><th>Status</th></tr></thead>
                <tbody>
                    {bookings.map((b)=>(
                        <tr key={b._id}>
                            <td>{shortId(b._id)}</td>
                            <td>{b.customer?.uname||'Deleted user'}<br/><small>{b.customer?.phone}</small></td>
                            <td>
                                {b.lines?.length?b.lines.map((l,i)=><div key={i}>{l.qty} x {l.name}</div>):b.items}
                                {b.express&&<div><small>Express</small></div>}
                                {b.notes&&<div><small>“{b.notes}”</small></div>}
                            </td>
                            <td>{b.location}</td>
                            <td>{fmtDate(b.dateTime)}</td>
                            <td>{omr(b.bill)}</td>
                            <td className='status-cell'>
                                <Badge kind={b.status}>{capital(b.status)}</Badge>
                                {b.status==='pending'&&(<>
                                    <button className='icon-btn ok' title='Accept' aria-label='Accept' onClick={()=>set(b._id,'accepted')}><BsCheckCircleFill/></button>
                                    <button className='icon-btn no' title='Reject' aria-label='Reject'
                                        onClick={()=>window.confirm('Reject this order?')&&set(b._id,'rejected')}><BsXCircleFill/></button>
                                </>)}
                                {b.status==='accepted'&&(
                                    <button className='btn-small' onClick={()=>set(b._id,'completed')}>Mark completed</button>
                                )}
                            </td>
                        </tr>
                    ))}
                    {!isLoading&&!bookings.length&&<tr><td colSpan={7} className='empty'>No orders yet</td></tr>}
                </tbody>
            </table>
        </div>
    );
};

const ManageServices=()=>{
    const services=useSelector((state)=>state.user.user.services)||[];
    const dispatch=useDispatch();
    const [editing,setEditing]=useState(null); // index of the row being edited
    const [draft,setDraft]=useState(EMPTY);
    const [fresh,setFresh]=useState(EMPTY);
    const [info,setInfo]=useState({type:'',text:''});
    const [busy,setBusy]=useState(false);

    // every change sends the whole list, the server replaces it
    const save=async(list,okText)=>{
        setBusy(true);
        const result=await dispatch(saveServices(list));
        setBusy(false);
        if(saveServices.fulfilled.match(result)){
            setInfo({type:'success',text:okText});
            return true;
        }
        setInfo({type:'danger',text:result.payload});
        return false;
    };

    const valid=(s)=>s.name.trim()&&s.price!==''&&Number(s.price) >= 0;

    const add=async(e)=>{
        e.preventDefault();
        if(!valid(fresh)) return setInfo({type:'danger',text:'Enter a service name and a price.'});
        if(await save([...services,{...fresh,price:Number(fresh.price)}],`${fresh.name} added`)) setFresh(EMPTY);
    };

    const startEdit=(i)=>{
        setEditing(i);
        setDraft({...services[i],price:String(services[i].price)});
    };

    const saveEdit=async()=>{
        if(!valid(draft)) return setInfo({type:'danger',text:'Enter a service name and a price.'});
        const list=services.map((s,i)=>i===editing?{...draft,price:Number(draft.price)}:s);
        if(await save(list,'Service updated')) setEditing(null);
    };

    const remove=(i)=>{
        if(window.confirm(`Remove ${services[i].name}?`))
            save(services.filter((_,j)=>j!==i),'Service removed');
    };

    const field=(obj,setObj,key,placeholder,type='text')=>(
        <input className='form-control bh-input input-sm' type={type} step={type==='number'?'0.001':undefined} min={type==='number'?0:undefined}
            placeholder={placeholder} value={obj[key]??''} onChange={(e)=>setObj({...obj,[key]:e.target.value})}/>
    );

    return(
        <div className='table-wrap table-rounded services-wrap'>
            {info.text&&<Alert color={info.type} className='py-2 m-2' toggle={()=>setInfo({type:'',text:''})}>{info.text}</Alert>}
            <table className='bh-table'>
                <thead><tr><th>Service</th><th>Unit</th><th>Price</th><th/></tr></thead>
                <tbody>
                    {services.map((s,i)=>editing===i?(
                        <tr key={s._id||i}>
                            <td>{field(draft,setDraft,'name','Service name')}{field(draft,setDraft,'description','Short description (optional)')}</td>
                            <td>{field(draft,setDraft,'unit','per kg')}</td>
                            <td>{field(draft,setDraft,'price','0.400','number')}</td>
                            <td className='text-end text-nowrap'>
                                <button className='btn-small' onClick={saveEdit} disabled={busy}>Save</button>
                                <button className='btn-small muted' onClick={()=>setEditing(null)}>Cancel</button>
                            </td>
                        </tr>
                    ):(
                        <tr key={s._id||i}>
                            <td>{s.name}{s.description&&<><br/><small>{s.description}</small></>}</td>
                            <td>{s.unit}</td>
                            <td>{omr(s.price)}</td>
                            <td className='text-end text-nowrap'>
                                <button className='btn-small muted' onClick={()=>startEdit(i)} disabled={busy}>Edit</button>
                                <button className='btn-small danger' onClick={()=>remove(i)} disabled={busy}>Remove</button>
                            </td>
                        </tr>
                    ))}
                    {!services.length&&<tr><td colSpan={4} className='empty'>No services yet. Add your first one below so customers can book.</td></tr>}
                </tbody>
            </table>

            <form className='add-service' onSubmit={add}>
                <div className='grow-2'><label className='find-label-sm'>New service</label>{field(fresh,setFresh,'name','example: Washing only')}</div>
                <div><label className='find-label-sm'>Unit</label>{field(fresh,setFresh,'unit','example: per kg')}</div>
                <div><label className='find-label-sm'>Price</label>{field(fresh,setFresh,'price','example: 0.400','number')}</div>
                <button type='submit' className='btn bh-btn' disabled={busy}>{busy?<Spinner size='sm'/>:'Add Service'}</button>
            </form>
        </div>
    );
};

const BusinessDashboard=()=>{
    const {bookings,isLoading,isError,message}=useSelector((state)=>state.booking);
    const myId=useSelector((state)=>state.user.user._id);
    const dispatch=useDispatch();
    const location=useLocation();
    const [tab,setTab]=useState(TABS.includes(location.state?.tab)?location.state.tab:'Orders');

    // a notification can open a tab, even while this page is already showing (each visit has its own key)
    const [visit,setVisit]=useState(location.key);
    if(visit!==location.key){
        setVisit(location.key);
        if(TABS.includes(location.state?.tab)) setTab(location.state.tab);
    }

    useEffect(()=>{
        dispatch(fetchMyBookings());
    },[dispatch]);

    const count=(s)=>bookings.filter((b)=>b.status===s).length;
    const revenue=bookings.filter((b)=>b.status==='completed').reduce((sum,b)=>sum + (b.bill||0),0);

    return(
        <main className='auth-main admin-main'>
            {isError&&<Alert color='danger' className='py-2'>{message}</Alert>}
            <div className='stat-row'>
                <StatCard label='NEW REQUESTS' value={count('pending')}/>
                <StatCard label='ACCEPTED, TO DO' value={count('accepted')}/>
                <StatCard label='COMPLETED REVENUE' value={omr(revenue)}/>
            </div>

            <div className='bh-tabs admin-tabs page-tabs'>
                {TABS.map((t)=>(
                    <button key={t} className={'bh-tab'+(tab===t?' active':'')} onClick={()=>setTab(t)}>{t}</button>
                ))}
            </div>

            {isLoading&&!bookings.length&&tab==='Orders'&&<div className='text-center py-4'><Spinner/></div>}
            {tab==='Orders'&&<Orders/>}
            {tab==='Manage Services'&&<ManageServices/>}
            {tab==='Reviews'&&<ReviewList businessId={myId} title='What customers say'
                emptyText='No reviews yet. Customers can rate you after a completed booking.'/>}
        </main>
    );
};

export default BusinessDashboard;
