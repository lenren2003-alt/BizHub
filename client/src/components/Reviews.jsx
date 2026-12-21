import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {Alert,Spinner} from 'reactstrap';
import {BsStarFill,BsStarHalf,BsStar,BsPatchCheckFill} from 'react-icons/bs';
import {fetchReviews,postReview} from '../features/ReviewSlice';

const day=(d)=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});

// 1 to 5 stars for showing a rating (halves for averages like 4.5)
export const Stars=({value,size=14})=>(
    <span className='stars' role='img' aria-label={`${value} out of 5 stars`}>
        {[1,2,3,4,5].map((n)=>{
            const Icon=value >= n?BsStarFill:value >= n - 0.5?BsStarHalf:BsStar;
            return <Icon key={n} size={size}/>;
        })}
    </span>
);

// all reviews of one business with the average on top
export const ReviewList=({businessId,title='Reviews',emptyText='No reviews yet.'})=>{
    const dispatch=useDispatch();
    const {businessId:loadedId,list,average,count,isLoading,message}=useSelector((state)=>state.review);
    const ready=loadedId===businessId;

    useEffect(()=>{
        if(businessId) dispatch(fetchReviews(businessId));
    },[dispatch,businessId]);

    return(
        <section className='complaints reviews mt-4'>
            <div className='complaints-head'>
                <h2 className='complaints-title'>{title}</h2>
                {ready&&count > 0&&(
                    <div className='review-summary'>
                        <span className='review-average'>{average.toFixed(1)}</span>
                        <Stars value={average} size={16}/>
                        <span className='review-count'>{count} {count===1?'review':'reviews'}</span>
                    </div>
                )}
            </div>

            {isLoading&&!list.length&&<div className='text-center my-3'><Spinner size='sm'/></div>}
            {message&&<Alert color='danger' className='py-2'>{message}</Alert>}
            {ready&&!isLoading&&!message&&!list.length&&<p className='auth-text text-center my-4 mx-auto'>{emptyText}</p>}

            {ready&&list.map((r)=>(
                <div key={r._id} className='complaint'>
                    <div className='complaint-top'>
                        <Stars value={r.rating}/>
                        <span className='complaint-date'>{day(r.reviewDate||r.createdAt)}</span>
                    </div>
                    {r.comment&&<p className='complaint-text mb-2'>{r.comment}</p>}
                    <div className='complaint-from'>
                        {r.customer?.uname||'Former customer'}
                        {r.verified&&<span className='review-verified'><BsPatchCheckFill/> Verified booking</span>}
                    </div>
                </div>
            ))}
        </section>
    );
};

// customer: rate a business (shown in a pop-up from a completed booking)
export const RateForm=({businessId,onDone})=>{
    const dispatch=useDispatch();
    const [rating,setRating]=useState(0);
    const [hover,setHover]=useState(0);
    const [comment,setComment]=useState('');
    const [error,setError]=useState('');
    const [busy,setBusy]=useState(false);

    const send=async(e)=>{
        e.preventDefault();
        if(!rating) return setError('Choose from 1 to 5 stars.');
        setBusy(true);
        setError('');
        const result=await dispatch(postReview({business:businessId,rating,comment}));
        setBusy(false);
        if(postReview.rejected.match(result)) return setError(result.payload);
        onDone();
    };

    return(
        <form className='rate-form' onSubmit={send}>
            <div className='rate-stars' role='radiogroup' aria-label='Rating' onMouseLeave={()=>setHover(0)}>
                {[1,2,3,4,5].map((n)=>(
                    <button key={n} type='button' role='radio' aria-checked={rating===n} aria-label={`${n} ${n===1?'star':'stars'}`}
                        className={(hover||rating) >= n?'on':''} onMouseEnter={()=>setHover(n)} onClick={()=>setRating(n)}>
                        {(hover||rating) >= n?<BsStarFill size={30}/>:<BsStar size={30}/>}
                    </button>
                ))}
            </div>
            <textarea className='form-control bh-input' rows={3} maxLength={500} placeholder='Tell others about your experience (optional)'
                value={comment} onChange={(e)=>setComment(e.target.value)}/>
            {error&&<Alert color='danger' className='py-1 px-2 mb-0'>{error}</Alert>}
            <div className='d-flex gap-2'>
                <button type='submit' className='btn bh-btn btn-sm flex-grow-1' disabled={busy}>{busy?<Spinner size='sm'/>:'Send review'}</button>
                <button type='button' className='btn btn-outline-secondary btn-sm' onClick={onDone} disabled={busy}>Cancel</button>
            </div>
        </form>
    );
};
