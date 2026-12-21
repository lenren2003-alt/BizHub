import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {Alert,Modal,ModalBody,ModalHeader,Spinner} from 'reactstrap';
import {fetchMyBookings,setBookingStatus} from '../../features/BookingSlice';
import {distanceKm} from '../../constants/areas';
import {BusinessLogo,Badge,omr,fmtDate,capital,shortId} from '../shared';
import {fetchMyReviews} from '../../features/ReviewSlice';
import {Stars,RateForm} from '../Reviews';

const MyBookings=()=>{
    const user=useSelector((state)=>state.user.user);
    const {bookings,isLoading,isError,message}=useSelector((state)=>state.booking);
    const myReviews=useSelector((state)=>state.review.mine);
    const dispatch=useDispatch();
    const [rating,setRating]=useState(null); // the completed booking being rated (opens the pop-up)

    useEffect(()=>{
        dispatch(fetchMyBookings());
        dispatch(fetchMyReviews());
    },[dispatch]);

    // one review per business, so every booking with that business shows it
    const reviewOf=(bizId)=>myReviews.find((r)=>String(r.business)===String(bizId));

    const cancel=(b)=>{
        if(window.confirm(`Cancel booking #${shortId(b._id)}?`))
            dispatch(setBookingStatus({id:b._id,status:'cancelled'}));
    };

    if(isLoading&&!bookings.length) return <div className='text-center py-4'><Spinner/></div>;

    return(<>
        {isError&&<Alert color='danger' className='py-2'>{message}</Alert>}
        <div className='booking-grid'>
            {bookings.map((b)=>{
                const km=distanceKm(user.area,b.business?.area);
                return(
                    <div key={b._id} className='booking-card'>
                        <div className='booking-head'>
                            <BusinessLogo category={b.business?.businessCategory} size={30}/>
                            <div>
                                <div className='biz-row-name'>{b.business?.businessName||'Deleted business'}</div>
                                <div className='biz-row-meta'>
                                    <span>{b.business?.businessCategory}</span><span>{b.business?.area}</span>
                                    {km!==null&&<span>{km} KM</span>}
                                </div>
                            </div>
                        </div>
                        <div className='booking-when'>
                            Booking #{shortId(b._id)} · {fmtDate(b.dateTime)}<br/>{b.location}
                        </div>
                        <div className='booking-items'>
                            {(b.lines?.length?b.lines:[]).map((l,i)=><div key={i}>{l.qty} x {l.name}</div>)}
                            {!b.lines?.length&&b.items}
                            {b.express&&<div>+ Express service</div>}
                        </div>
                        <div className='booking-bill'>{omr(b.bill)}</div>
                        {b.status==='completed'&&b.business?._id&&(()=>{
                            const mine=reviewOf(b.business._id);
                            if(mine) return <div className='booking-rated'>Your rating <Stars value={mine.rating}/></div>;
                            return <button className='btn-small rate-btn' onClick={()=>setRating(b)}>Rate this business</button>;
                        })()}
                        <div className='booking-foot'>
                            {b.status==='pending'
                                ?<button className='btn-cancel' onClick={()=>cancel(b)}>Cancel Booking</button>
                                :<span/>}
                            <Badge kind={b.status}>{capital(b.status)}</Badge>
                        </div>
                    </div>
                );
            })}
        </div>

        {/* rating pop-up: only completed bookings have the button that opens it */}
        <Modal isOpen={!!rating} toggle={()=>setRating(null)} centered>
            <ModalHeader toggle={()=>setRating(null)}>Rate {rating?.business?.businessName}</ModalHeader>
            <ModalBody>
                {rating&&(<>
                    <p className='auth-text mb-2'>Booking #{shortId(rating._id)} · {fmtDate(rating.dateTime)}</p>
                    <RateForm businessId={rating.business._id} onDone={()=>setRating(null)}/>
                </>)}
            </ModalBody>
        </Modal>
        {!isLoading&&!bookings.length&&<p className='auth-text text-center mt-4 mx-auto'>You have no bookings yet. Find a service to book your first one.</p>}
    </>);
};

export default MyBookings;
