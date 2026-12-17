import { describe,it,expect,vi,beforeEach } from "vitest";
import { render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import Contact from "../Contact";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import MessageSlice from "../../features/MessageSlice";

vi.mock("axios");

const makeStore=(role)=>configureStore({
    reducer:{
        user:(state={
            isLoading:false,
            isError:false,
            isSucess:false,
            user:{email:"abc.123@gmail.com",uname:"Test User",role:role},
            token:"test-token",
            message:""
        })=>state,
        contact:MessageSlice
    }
});

const complaint={_id:"1",senderRole:"customer",createdAt:"2026-10-15",status:"open",name:"Salim Al-Harthy",email:"salim.h@gmail.com",subject:"Laundry order delivered late",message:"The clothes arrived two days late."};

describe("Complaints",()=>{
    const renderContact=(role)=>{
        render(
            <Provider store={makeStore(role)}>
                <BrowserRouter>
                    <Contact/>
                </BrowserRouter>
            </Provider>
        )
    }
    beforeEach(()=>{
        vi.resetAllMocks();
    })
    it("Customer Message Is Sent To The Server",async()=>{
        axios.post.mockResolvedValue({data:{message:"Thank you! Your message has been sent."}});
        renderContact("customer");
        const user=userEvent.setup();
        await user.type(screen.getByPlaceholderText(/problem with a booking/i),"Late delivery");
        await user.type(screen.getByPlaceholderText(/write your message here/i),"The clothes arrived two days late.");
        await user.click(screen.getByRole("button",{name:/send message/i}));
        expect(await screen.findByText(/your message has been sent/i)).toBeInTheDocument();
        expect(axios.post).toHaveBeenCalledTimes(1);
        const [url,body,config]=axios.post.mock.calls[0];
        expect(url).toMatch(/\/contact$/);
        expect(body).toMatchObject({subject:"Late delivery",email:"abc.123@gmail.com"});
        expect(config.headers.Authorization).toBe("Bearer test-token");
    })
    it("Radio Button Chooses The Message Type",async()=>{
        axios.post.mockResolvedValue({data:{message:"Thank you! Your message has been sent."}});
        renderContact("customer");
        const user=userEvent.setup();
        expect(screen.getByLabelText("Complaint")).toBeChecked();
        await user.click(screen.getByLabelText("Suggestion"));
        expect(screen.getByLabelText("Suggestion")).toBeChecked();
        expect(screen.getByLabelText("Complaint")).not.toBeChecked();
        await user.type(screen.getByPlaceholderText(/problem with a booking/i),"Add dark mode");
        await user.type(screen.getByPlaceholderText(/write your message here/i),"It would be easier to read at night.");
        await user.click(screen.getByRole("button",{name:/send message/i}));
        expect(await screen.findByText(/your message has been sent/i)).toBeInTheDocument();
        expect(axios.post.mock.calls[0][1]).toMatchObject({kind:"suggestion"});
    })
    it("Server Error Is Shown To The User",async()=>{
        axios.post.mockRejectedValue({response:{data:{message:"Please sign in again"}}});
        renderContact("business");
        const user=userEvent.setup();
        await user.type(screen.getByPlaceholderText(/problem with a booking/i),"Late delivery");
        await user.type(screen.getByPlaceholderText(/write your message here/i),"The clothes arrived two days late.");
        await user.click(screen.getByRole("button",{name:/send message/i}));
        expect(await screen.findByText("Please sign in again")).toBeInTheDocument();
        expect(screen.queryByText(/your message has been sent/i)).not.toBeInTheDocument();
    })
    it("Admin Sees And Resolves Real Complaints",async()=>{
        axios.get.mockResolvedValue({data:{complaints:[complaint]}});
        axios.patch.mockResolvedValue({data:{complaint:{...complaint,status:"resolved"}}});
        renderContact("admin");
        const user=userEvent.setup();
        expect(await screen.findByText("Laundry order delivered late")).toBeInTheDocument();
        expect(axios.get.mock.calls[0][0]).toMatch(/\/admin\/messages$/);
        await user.click(screen.getByRole("button",{name:/mark as resolved/i}));
        expect(await screen.findByText(/resolved ✓/i)).toBeInTheDocument();
        expect(axios.patch.mock.calls[0][0]).toMatch(/\/admin\/messages\/1\/status$/);
        expect(axios.patch.mock.calls[0][1]).toEqual({status:"resolved"});
    })
    it("Customer Sees Own Messages And Their Status",async()=>{
        axios.get.mockResolvedValue({data:{messages:[
            {...complaint,kind:"complaint",status:"resolved"},
            {_id:"2",kind:"question",subject:"Opening hours",message:"Are you open on Friday?",status:"open",createdAt:"2026-10-16"},
        ]}});
        renderContact("customer");
        const user=userEvent.setup();
        expect(await screen.findByText("Laundry order delivered late")).toBeInTheDocument();
        expect(axios.get.mock.calls[0][0]).toMatch(/\/contact\/mine$/);
        expect(screen.getByText("Resolved ✓")).toBeInTheDocument();
        await user.click(screen.getByRole("button",{name:"Pending"}));
        expect(screen.getByText("Opening hours")).toBeInTheDocument();
        expect(screen.queryByText("Laundry order delivered late")).not.toBeInTheDocument();
        expect(screen.queryByRole("button",{name:/mark as resolved/i})).not.toBeInTheDocument();
    })
})
