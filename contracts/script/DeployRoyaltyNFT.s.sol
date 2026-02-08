// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {RoyaltyNFT} from "../src/RoyaltyNFT.sol";

contract DeployRoyaltyNFT is Script {
    function run() external {
        string memory name_ = vm.envOr("NFT_NAME", string("Royalty Collection"));
        string memory symbol_ = vm.envOr("NFT_SYMBOL", string("ROYAL"));
        string memory baseUri_ = vm.envOr("NFT_BASE_URI", string("ipfs://collection/"));
        uint256 maxSupply_ = vm.envOr("NFT_MAX_SUPPLY", uint256(10));
        address royaltyReceiver = vm.envOr("ROYALTY_RECEIVER", msg.sender);
        uint96 royaltyFee = uint96(vm.envOr("ROYALTY_FEE_BPS", uint256(500)));

        vm.startBroadcast();
        new RoyaltyNFT(name_, symbol_, baseUri_, maxSupply_, royaltyReceiver, royaltyFee);
        vm.stopBroadcast();
    }
}
