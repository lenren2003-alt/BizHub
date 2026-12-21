import {Link,NavLink} from 'react-router-dom';
import {useSelector,useDispatch} from 'react-redux';
import {resetStatus} from '../features/UserSlice';
import {clearNotifications} from '../features/NotificationSlice';
import NotificationBell from './NotificationBell';

export const Brand=()=>(
    <Link to="/" className="brand text-decoration-none">
        <span className="brand-en">Biz<span className="brand-hub">Hub</span> Oman</span>
        <span className="brand-ar">بيزهب عُمان</span>
    </Link>
);

// Header with only the logo (login / register pages)
// Header with navigation (after sign in)
const Header=({showNav=false})=>{
    const user=useSelector((state)=>state.user.user);
    const dispatch=useDispatch();

    return(
        <header className="site-header">
            <div className="site-header-inner">
                <Brand/>
                {showNav&&(
                    <nav className="site-nav">
                        <NavLink to="/home" className="nav-pill">Home</NavLink>
                        <NavLink to="/about" className="nav-pill">About Us</NavLink>
                        <NavLink to="/contact" className="nav-pill">Contacts</NavLink>
                        <NavLink to="/developers" className="nav-pill">Developers</NavLink>
                        <NavLink to="/profile" className="nav-pill">My Profile</NavLink>
                        {user?.email&&<NotificationBell/>}
                        {user?.email&&(
                            <button className="nav-signout" onClick={()=>{dispatch(clearNotifications());dispatch(resetStatus());}}>Sign out</button>
                        )}
                    </nav>
                )}
            </div>
        </header>
    );
};

export default Header;
