import { describe,it,expect,vi,beforeEach } from "vitest";
import { render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { MemoryRouter,Routes,Route,useLocation } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import NotificationSlice from "../../features/NotificationSlice";
import NotificationBell from "../NotificationBell";

vi.mock("axios");

const makeStore=()=>configureStore({
    reducer:{
        user:(state={user:{_id:"c1",email:"abc.123@gmail.com",role:"customer"},token:"test-token"})=>state,
        notification:NotificationSlice
    }
});

const list=[
    {_id:"n1",type:"booking",title:"Booking accepted",text:"Sparkle Wash accepted your booking #0848.",link:"/home",tab:"My Bookings",isRead:false,createdAt:new Date().toISOString()},
    {_id:"n2",type:"review",title:"New 5-star review",text:"Salim: \"Great\"",link:"/home",tab:"Reviews",isRead:true,createdAt:"2026-12-01"},
];

// shows where the bell sent us
const Where=()=>{
    const location=useLocation();
    return <p>at {location.pathname} {location.state?.tab}</p>;
};

const renderBell=()=>render(
    <Provider store={makeStore()}>
        <MemoryRouter initialEntries={["/contact"]}>
            <NotificationBell/>
            <Routes><Route path="*" element={<Where/>}/></Routes>
        </MemoryRouter>
    </Provider>
);

describe("Notifications",()=>{
    beforeEach(()=>{
        vi.resetAllMocks();
        axios.get.mockResolvedValue({data:{notifications:list,unread:1}});
        axios.patch.mockResolvedValue({data:{}});
        axios.delete.mockResolvedValue({data:{}});
    })
    it("Bell Shows The Unread Count And The List",async()=>{
        renderBell();
        const user=userEvent.setup();
        const bell=await screen.findByRole("button",{name:"Notifications, 1 unread"});
        expect(axios.get.mock.calls[0][0]).toMatch(/\/notifications$/);
        await user.click(bell);
        expect(screen.getByText("Booking accepted")).toBeInTheDocument();
        expect(screen.getByText("New 5-star review")).toBeInTheDocument();
        await user.click(screen.getByRole("button",{name:/mark all as read/i}));
        expect(axios.patch.mock.calls[0][0]).toMatch(/\/notifications\/read-all$/);
        expect(await screen.findByRole("button",{name:"Notifications"})).toBeInTheDocument();
    })
    it("Clicking A Notification Opens Its Page And Marks It Read",async()=>{
        renderBell();
        const user=userEvent.setup();
        await user.click(await screen.findByRole("button",{name:"Notifications, 1 unread"}));
        await user.click(screen.getByText("Booking accepted"));
        expect(axios.patch.mock.calls[0][0]).toMatch(/\/notifications\/n1\/read$/);
        expect(screen.getByText("at /home My Bookings")).toBeInTheDocument();
        expect(screen.queryByText("New 5-star review")).not.toBeInTheDocument();
    })
    it("A Notification Can Be Deleted",async()=>{
        renderBell();
        const user=userEvent.setup();
        await user.click(await screen.findByRole("button",{name:"Notifications, 1 unread"}));
        await user.click(screen.getAllByRole("button",{name:/delete notification/i})[1]);
        expect(axios.delete.mock.calls[0][0]).toMatch(/\/notifications\/n2$/);
        expect(await screen.findByText("Booking accepted")).toBeInTheDocument();
        expect(screen.queryByText("New 5-star review")).not.toBeInTheDocument();
    })
})
