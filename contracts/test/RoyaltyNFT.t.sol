// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC721Receiver, RoyaltyNFT} from "../src/RoyaltyNFT.sol";

contract ERC721ReceiverMock is IERC721Receiver {
    address public lastOperator;
    address public lastFrom;
    uint256 public lastTokenId;
    bytes public lastData;

    function onERC721Received(
        address operator,
        address from,
        uint256 tokenId,
        bytes calldata data
    ) external returns (bytes4) {
        lastOperator = operator;
        lastFrom = from;
        lastTokenId = tokenId;
        lastData = data;
        return IERC721Receiver.onERC721Received.selector;
    }
}

contract NonReceiver {}

contract RoyaltyNFTTest is Test {
    RoyaltyNFT private nft;

    address private alice = address(0xA11CE);
    address private bob = address(0xB0B);
    uint256 private constant MAX_SUPPLY = 3;
    uint96 private constant DEFAULT_FEE = 500; // 5%

    function setUp() public {
        nft = new RoyaltyNFT(
            "Royalty Collection",
            "ROYAL",
            "ipfs://collection/",
            MAX_SUPPLY,
            address(this),
            DEFAULT_FEE
        );
    }

    function testMetadata() public view {
        assertEq(nft.name(), "Royalty Collection");
        assertEq(nft.symbol(), "ROYAL");
        assertEq(nft.baseURI(), "ipfs://collection/");
    }

    function testMintIncrementsSupplyAndSetsOwner() public {
        uint256 tokenId = nft.mint(alice);

        assertEq(tokenId, 1);
        assertEq(nft.totalSupply(), 1);
        assertEq(nft.ownerOf(tokenId), alice);
        assertEq(nft.balanceOf(alice), 1);
        assertEq(nft.tokenURI(tokenId), "ipfs://collection/1");
    }

    function testMintToZeroAddressReverts() public {
        vm.expectRevert("ERC721: mint to the zero address");
        nft.mint(address(0));
    }

    function testMintRespectsMaxSupply() public {
        nft.mint(alice);
        nft.mint(alice);
        nft.mint(alice);

        vm.expectRevert("ERC721: max supply reached");
        nft.mint(alice);
    }

    function testApproveAndTransferFrom() public {
        uint256 tokenId = nft.mint(alice);

        vm.prank(alice);
        nft.approve(bob, tokenId);

        vm.prank(bob);
        nft.transferFrom(alice, bob, tokenId);

        assertEq(nft.ownerOf(tokenId), bob);
        assertEq(nft.balanceOf(alice), 0);
        assertEq(nft.balanceOf(bob), 1);
        assertEq(nft.getApproved(tokenId), address(0));
    }

    function testSetApprovalForAll() public {
        uint256 tokenId = nft.mint(alice);

        vm.prank(alice);
        nft.setApprovalForAll(bob, true);

        vm.prank(bob);
        nft.transferFrom(alice, bob, tokenId);

        assertEq(nft.ownerOf(tokenId), bob);
    }

    function testSafeTransferToReceiver() public {
        uint256 tokenId = nft.mint(alice);
        ERC721ReceiverMock receiver = new ERC721ReceiverMock();

        vm.prank(alice);
        nft.safeTransferFrom(alice, address(receiver), tokenId, "hello");

        assertEq(nft.ownerOf(tokenId), address(receiver));
        assertEq(receiver.lastFrom(), alice);
        assertEq(receiver.lastTokenId(), tokenId);
        assertEq(receiver.lastData(), "hello");
    }

    function testSafeTransferToNonReceiverReverts() public {
        uint256 tokenId = nft.mint(alice);
        NonReceiver receiver = new NonReceiver();

        vm.prank(alice);
        vm.expectRevert("ERC721: transfer to non ERC721Receiver implementer");
        nft.safeTransferFrom(alice, address(receiver), tokenId);
    }

    function testBurnRemovesOwnership() public {
        uint256 tokenId = nft.mint(alice);

        vm.prank(alice);
        nft.burn(tokenId);

        vm.expectRevert("ERC721: owner query for nonexistent token");
        nft.ownerOf(tokenId);
        assertEq(nft.balanceOf(alice), 0);
    }

    function testDefaultRoyaltyInfo() public view {
        (address receiver, uint256 amount) = nft.royaltyInfo(1, 1 ether);
        assertEq(receiver, address(this));
        assertEq(amount, 0.05 ether);
    }

    function testTokenRoyaltyOverride() public {
        nft.setTokenRoyalty(1, bob, 1_000); // 10%

        (address receiver, uint256 amount) = nft.royaltyInfo(1, 2 ether);
        assertEq(receiver, bob);
        assertEq(amount, 0.2 ether);
    }

    function testResetTokenRoyalty() public {
        nft.setTokenRoyalty(1, bob, 1_000);
        nft.resetTokenRoyalty(1);

        (address receiver, uint256 amount) = nft.royaltyInfo(1, 2 ether);
        assertEq(receiver, address(this));
        assertEq(amount, 0.1 ether);
    }

    function testDeleteDefaultRoyalty() public {
        nft.deleteDefaultRoyalty();

        (address receiver, uint256 amount) = nft.royaltyInfo(1, 1 ether);
        assertEq(receiver, address(0));
        assertEq(amount, 0);
    }

    function testOnlyOwnerSetBaseURI() public {
        vm.prank(alice);
        vm.expectRevert("Owner: caller is not the owner");
        nft.setBaseURI("ipfs://new/");
    }
}

