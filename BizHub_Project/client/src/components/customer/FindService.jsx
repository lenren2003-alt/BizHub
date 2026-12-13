import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Alert, Spinner } from 'reactstrap';
import { BsSearch } from 'react-icons/bs';
import { fetchBusinesses } from '../../features/BookingSlice';
import { AREAS, AREA_COORDS, CATEGORIES, distanceKm } from '../../constants/areas';
import { BusinessLogo } from '../shared';

// OpenStreetMap embed: no API key or extra package needed
const mapUrl = (area) => {
    const [lat, lon] = AREA_COORDS[area] || AREA_COORDS["Al Khuwair"];
    const d = 0.03;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d},${lon + d},${lat + d}&layer=mapnik&marker=${lat},${lon}`;
};

const FindService = () => {
    const user = useSelector((state) => state.user.user);
    const { businesses, isLoading, isError, message } = useSelector((state) => state.booking);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [area, setArea] = useState(user.area || AREAS[0]);
    const [category, setCategory] = useState('All');
    const [q, setQ] = useState('');
    const [maxKm, setMaxKm] = useState(10);
    const [focus, setFocus] = useState(null);      // business shown on the map

    // wait a moment after typing before asking the server
    useEffect(() => {
        const t = setTimeout(() => dispatch(fetchBusinesses({ category, q })), 300);
        return () => clearTimeout(t);
    }, [dispatch, category, q]);

    const nearby = useMemo(() => businesses
        .map(b => ({ ...b, km: distanceKm(area, b.area) }))
        .filter(b => b.km === null || b.km <= maxKm)
        .sort((a, b) => (a.km ?? 999) - (b.km ?? 999)), [businesses, area, maxKm]);

    return (
        <div className='find-grid'>
            <div>
                <div className='auth-card find-filters'>
                    <label className='find-label' htmlFor='area'>Your Location</label>
                    <select id='area' className='form-select bh-input mb-3' value={area} onChange={e => { setArea(e.target.value); setFocus(null); }}>
                        {AREAS.map(a => <option key={a} value={a}>Muscat, {a}</option>)}
                    </select>

                    <div className='chip-row'>
                        {['All', ...CATEGORIES.filter(c => c !== 'Other')].map(c => (
                            <button key={c} type='button' className={'filter-pill chip' + (category === c ? ' active' : '')}
                                onClick={() => setCategory(c)}>{c}</button>
                        ))}
                    </div>

                    <div className='search-box'>
                        <input className='form-control bh-input' placeholder='Abaya, Karak, etc...' value={q} onChange={e => setQ(e.target.value)} />
                        <BsSearch className='search-icon' />
                    </div>

                    <label className='range-label' htmlFor='km'>Within {maxKm} KM</label>
                    <input id='km' type='range' min={1} max={50} value={maxKm} onChange={e => setMaxKm(Number(e.target.value))} className='bh-range' />
                </div>

                <h2 className='find-count'>{nearby.length} {nearby.length === 1 ? 'Business' : 'Businesses'} near {area}</h2>

                {isError && <Alert color='danger' className='py-2'>{message}</Alert>}
                {isLoading && !businesses.length && <div className='text-center py-3'><Spinner /></div>}

                <div className='biz-list'>
                    {nearby.map(b => (
                        <div key={b._id} className={'biz-row' + (focus?._id === b._id ? ' focused' : '')}
                            onMouseEnter={() => setFocus(b)}>
                            <span className='biz-row-logo'><BusinessLogo category={b.businessCategory} size={30} /></span>
                            <div className='biz-row-info'>
                                <div className='biz-row-name'>{b.businessName}</div>
                                <div className='biz-row-meta'>
                                    <span>{b.businessCategory}</span><span>{b.area}</span>
                                    {b.km !== null && <span>{b.km} KM</span>}
                                </div>
                            </div>
                            <button className='btn bh-btn biz-view' onClick={() => navigate(`/business/${b._id}`)}>VIEW</button>
                        </div>
                    ))}
                    {!isLoading && !nearby.length && (
                        <p className='auth-text'>No businesses match. Try another category or a bigger distance.</p>
                    )}
                </div>
            </div>

            <div className='find-map'>
                <iframe title='Map' src={mapUrl(focus?.area || area)} loading='lazy' />
            </div>
        </div>
    );
};

export default FindService;
