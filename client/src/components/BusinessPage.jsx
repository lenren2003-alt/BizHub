import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {useNavigate,useParams} from 'react-router-dom';
import {Alert,Spinner} from 'reactstrap';
import {BsPlusLg,BsDashLg,BsCashCoin} from 'react-icons/bs';
import Header from './Header';
import Footer from './Footer';
import {BusinessLogo,omr} from './shared';
import {ReviewList} from './Reviews';
import {fetchBusiness,createBooking} from '../features/BookingSlice';
import {distanceKm,SCHEDULED,TIME_SLOTS,SPEED_NOTE} from '../constants/areas';

const EXPRESS_FEE=1; // must match the server

// "Your Order" / "Your Laundry" / "Your Booking"
const ORDER_TITLE={"Laundry":"Your Laundry","Car Wash":"Your Booking","Home Cleaning":"Your Booking"};
const MENU_TITLE={"Coffee Shop":"Menu"};

// tomorrow as yyyy-mm-dd, the earliest day a scheduled service can be booked
const tomorrow=()=>{
    const d=new Date();
    d.setDate(d.getDate() + 1);
    // local date: toISOString() is UTC, which gives the wrong day in Oman between midnight and 4 AM
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const slotTime=(date,slot)=>new Date(`${date}T${String(slot.hour).padStart(2,'0')}:00`);

const Dots=({left,right,bold})=>(
    <div className={'dot-line'+(bold?' bold':'')}>
        <span>{left}</span><span className='dots'/><span>{right}</span>
    </div>
);

const BusinessPage=()=>{
    const {id}=useParams();
    const user=useSelector((state)=>state.user.user);
    const {current:biz,isLoading,isError,message}=useSelector((state)=>state.booking);
    const dispatch=useDispatch();
    const navigate=useNavigate();

    const [qty,setQty]=useState({}); // serviceId -> quantity
    const [notes,setNotes]=useState('');
    const [address,setAddress]=useState('');
    const [date,setDate]=useState(tomorrow());
    const [slot,setSlot]=useState(null);
    const [express,setExpress]=useState(false);
    const [error,setError]=useState('');
    const [sending,setSending]=useState(false);

    useEffect(()=>{
        dispatch(fetchBusiness(id));
    },[dispatch,id]);

    // only customers book; the others go back to their own home page
    useEffect(()=>{
        if(user?.role&&user.role!=='customer') navigate('/home',{replace:true});
    },[user,navigate]);

    if(isLoading||(!biz&&!isError)||(biz&&biz._id!==id)) return <div className='bh-page'><Header showNav/><div className='text-center py-5'><Spinner/></div></div>;
    if(!biz) return(
        <div className='bh-page'><Header showNav/>
            <main className='auth-main'><Alert color='danger'>{message}</Alert></main>
        </div>
    );

    const cat=biz.businessCategory;
    const scheduled=SCHEDULED.includes(cat);
    const slots=TIME_SLOTS[cat]||TIME_SLOTS.default;
    const km=distanceKm(user.area,biz.area);
    const delivers=biz.homeServiceKm?(km===null||km <= biz.homeServiceKm):true;

    const change=(sid,by)=>setQty((q)=>({...q,[sid]:Math.max(0,(q[sid]||0) + by)}));
    const picked=biz.services.filter((s)=>qty[s._id] > 0);
    const subtotal=picked.reduce((sum,s)=>sum + s.price * qty[s._id],0);
    const fee=cat==='Laundry'&&express?EXPRESS_FEE:0;
    const total=subtotal + fee;

    const book=async()=>{
        setError('');
        if(!picked.length) return setError('Choose at least one item.');
        if(!address.trim()) return setError('Enter the delivery address.');
        let dateTime=new Date();
        if(scheduled){
            if(!slot) return setError('Choose a time.');
            dateTime=slotTime(date,slot);
            if(!(dateTime > new Date())) return setError('Choose a date and time in the future.');
        }
        setSending(true);
        const result=await dispatch(createBooking({
            business:biz._id,
            lines:picked.map((s)=>({serviceId:s._id,qty:qty[s._id]})),
            location:address,notes,express:fee > 0,dateTime,
        }));
        setSending(false);
        if(createBooking.fulfilled.match(result))
            navigate('/home',{state:{tab:'My Bookings'}});
        else
            setError(result.payload);
    };

    return(
        <div className='bh-page'>
            <Header showNav/>
            <main className='auth-main wide-main'>
                {/* business header */}
                <div className='biz-hero'>
                    <div className='biz-hero-logo'><BusinessLogo category={cat} size={90}/></div>
                    <div>
                        <h1 className='biz-hero-name'>{biz.businessName}</h1>
                        <div className='biz-hero-meta'>Category : {cat}</div>
                        <div className='biz-hero-meta'>Location : {biz.area}{km!==null&&` (${km} KM away)`}</div>
                        <div className='hero-chips'>
                            <span className={'hero-chip'+(delivers?'':' muted')}>
                                {delivers?(cat==='Laundry'?'Free Pick Up & Delivery':'Delivers to you'):'Outside the delivery area'}
                            </span>
                            {SPEED_NOTE[cat]&&<span className='hero-chip'>{SPEED_NOTE[cat]}</span>}
                            {biz.openHours&&<span className='hero-chip'>Open {biz.openHours}</span>}
                        </div>
                    </div>
                </div>

                <div className='order-panel'>
                    {/* left: services */}
                    <div className='order-left'>
                        <h2 className='menu-title'>{MENU_TITLE[cat]||'Services & Prices'}</h2>
                        {!biz.services.length&&<p className='auth-text'>This business has not added its services yet.</p>}
                        {biz.services.map((s)=>(
                            <div key={s._id} className='menu-item'>
                                <div className='menu-text'>
                                    <Dots left={<strong>{s.name}</strong>} right={s.price.toFixed(3)}/>
                                    <small>{s.description||s.unit}</small>
                                </div>
                                <div className='qty'>
                                    <button type='button' className='qty-btn' aria-label={`Add ${s.name}`} onClick={()=>change(s._id,1)}><BsPlusLg/></button>
                                    <span className='qty-num'>{qty[s._id]||0}</span>
                                    <button type='button' className='qty-btn' aria-label={`Remove ${s.name}`} onClick={()=>change(s._id,-1)} disabled={!qty[s._id]}><BsDashLg/></button>
                                </div>
                            </div>
                        ))}

                        {scheduled&&(
                            <div className='schedule'>
                                <div className='schedule-pick'>
                                    <label className='find-label-sm' htmlFor='date'>{cat==='Laundry'?'Pick Up Date':'Service Date'}</label>
                                    <input id='date' type='date' className='form-control bh-input date-input' min={tomorrow()} value={date} onChange={(e)=>setDate(e.target.value)}/>
                                    <div className='find-label-sm mt-2'>{cat==='Laundry'?'Pick Up Time':'Time'}</div>
                                    <div className='chip-row'>
                                        {slots.map((t)=>(
                                            <button key={t.label} type='button' className={'filter-pill chip-sm'+(slot?.label===t.label?' active':'')}
                                                disabled={!(slotTime(date,t) > new Date())} onClick={()=>setSlot(t)}>{t.label}</button>
                                        ))}
                                    </div>
                                </div>
                                {cat==='Laundry'&&(
                                    <div className='speed-options'>
                                        <button type='button' className={'speed-opt'+(!express?' active':'')} onClick={()=>setExpress(false)}>
                                            Standard<br/><small>Back in 48 hrs, free</small>
                                        </button>
                                        <button type='button' className={'speed-opt'+(express?' active':'')} onClick={()=>setExpress(true)}>
                                            Express<br/><small>Back in 24 hrs, + {EXPRESS_FEE.toFixed(1)} R.O.</small>
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        <textarea className='form-control bh-input mt-3' rows={2} placeholder='Any special request'
                            value={notes} onChange={(e)=>setNotes(e.target.value)}/>
                    </div>

                    {/* right: summary */}
                    <div className='order-right'>
                        <div className='order-summary'>
                            <div className='summary-title'>{ORDER_TITLE[cat]||'Your Order'}</div>
                            {picked.length
                                ?picked.map((s)=><Dots key={s._id} left={`${qty[s._id]} x ${s.name}`} right={(s.price * qty[s._id]).toFixed(3)}/>)
                                :<p className='summary-empty'>Nothing added yet</p>}
                            <div className='summary-gap'/>
                            <Dots left='Subtotal' right={subtotal.toFixed(3)}/>
                            {cat==='Laundry'&&<Dots left={express?'Express service':'Standard service (free)'} right={fee.toFixed(3)}/>}
                            <div className='summary-gap'/>
                            <Dots left='Total' right={omr(total)} bold/>
                        </div>

                        <label className='find-label' htmlFor='addr'>{cat==='Car Wash'?'Car Location / Home Address':'Delivery Address'}</label>
                        <input id='addr' className='form-control bh-input mb-2' placeholder='Area, way, building, flat number'
                            value={address} onChange={(e)=>setAddress(e.target.value)}/>

                        <div className='pay-note'>
                            <BsCashCoin size={22}/>
                            <span><strong>Pay on delivery.</strong> BizHub doesn't take payments. Pay {biz.businessName} in cash or by card when your order arrives.</span>
                        </div>

                        {error&&<Alert color='danger' className='py-2 mt-2 mb-0'>{error}</Alert>}
                        <button className='btn bh-btn w-100 mt-2 book-btn' onClick={book} disabled={sending||!delivers}>
                            {sending?<Spinner size='sm'/>:'BOOK'}
                        </button>
                    </div>
                </div>

                <ReviewList businessId={biz._id} title='Customer reviews'
                    emptyText='No reviews yet. Customers can rate this business after a completed booking.'/>
            </main>
            <Footer/>
        </div>
    );
};

export default BusinessPage;
