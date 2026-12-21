import {useEffect,useRef,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {BsBell,BsCalendarCheck,BsStarFill,BsChatLeftText,BsX} from 'react-icons/bs';
import {fetchNotifications,markRead,markAllRead,removeNotification} from '../features/NotificationSlice';

const ICONS={booking:BsCalendarCheck,review:BsStarFill,message:BsChatLeftText};
const REFRESH_MS=30000; // check for new ones every 30 seconds

// "5 min ago", "2 h ago", "3 days ago"
const ago=(d)=>{
    const m=Math.floor((Date.now() - new Date(d)) / 60000);
    if(m < 1) return 'just now';
    if(m < 60) return `${m} min ago`;
    if(m < 24 * 60) return `${Math.floor(m / 60)} h ago`;
    const days=Math.floor(m / (24 * 60));
    return `${days} ${days===1?'day':'days'} ago`;
};

const NotificationBell=()=>{
    const {list,unread,message}=useSelector((state)=>state.notification);
    const dispatch=useDispatch();
    const navigate=useNavigate();
    const [open,setOpen]=useState(false);
    const box=useRef(null);

    useEffect(()=>{
        dispatch(fetchNotifications());
        const timer=setInterval(()=>dispatch(fetchNotifications()),REFRESH_MS);
        return ()=>clearInterval(timer);
    },[dispatch]);

    // close when clicking anywhere else
    useEffect(()=>{
        if(!open) return;
        const close=(e)=>{if(!box.current?.contains(e.target)) setOpen(false);};
        document.addEventListener('mousedown',close);
        return ()=>document.removeEventListener('mousedown',close);
    },[open]);

    const toggle=()=>{
        if(!open) dispatch(fetchNotifications());
        setOpen(!open);
    };

    const go=(n)=>{
        if(!n.isRead) dispatch(markRead(n._id));
        setOpen(false);
        navigate(n.link||'/home',{state:n.tab?{tab:n.tab}:undefined});
    };

    return(
        <div className='notif-wrap' ref={box}>
            <button type='button' className='notif-btn' onClick={toggle} aria-expanded={open}
                aria-label={unread?`Notifications, ${unread} unread`:'Notifications'}>
                <BsBell size={18}/>
                {unread > 0&&<span className='notif-badge'>{unread > 9?'9+':unread}</span>}
            </button>

            {open&&(
                <div className='notif-panel' role='dialog' aria-label='Notifications'>
                    <div className='notif-head'>
                        <span>Notifications</span>
                        {unread > 0&&<button type='button' className='notif-link' onClick={()=>dispatch(markAllRead())}>Mark all as read</button>}
                    </div>
                    {message&&<p className='notif-empty'>{message}</p>}
                    {!message&&!list.length&&<p className='notif-empty'>You have no notifications yet.</p>}
                    {list.map((n)=>{
                        const Icon=ICONS[n.type]||BsBell;
                        return(
                            <div key={n._id} className={'notif-item'+(n.isRead?'':' unread')}>
                                <button type='button' className='notif-main' onClick={()=>go(n)}>
                                    <span className={'notif-icon notif-'+n.type}><Icon size={14}/></span>
                                    <span className='notif-body'>
                                        <span className='notif-title'>{n.title}</span>
                                        <span className='notif-text'>{n.text}</span>
                                        <span className='notif-time'>{ago(n.createdAt)}</span>
                                    </span>
                                </button>
                                <button type='button' className='notif-remove' aria-label='Delete notification'
                                    onClick={()=>dispatch(removeNotification(n._id))}><BsX size={18}/></button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
